package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.entity.JobAttemptEntity;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.*;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.registry.JobHandlerRegistry;
import com.kamalkavin96.backend.jobengine.repository.*;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.utils.JobPayloadUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobClaimService {

    private final JobRepository jobRepository;
    private final JobStepRepository stepRepository;
    private final JobAttemptRepository attemptRepository;
    private final JobResourceLockRepository lockRepository;

    private final JobHandlerRegistry registry;
    private final JobEngineProperties properties;
    private final JobLogService logService;
    private final JobRuntimeConfiguration runtimeConfiguration;
    private final JobSseEventPublisher sseEventPublisher;

    // =====================================================
    // CLAIM EXECUTION
    // =====================================================

    @Transactional
    public Optional<JobExecutionClaim> claim(
            String jobId,
            String processorId) {

        if (!properties.isEnabled()
                || !runtimeConfiguration.isProcessorEnabled()) {

            return Optional.empty();
        }

        JobEntity job = jobRepository
                .findByJobIdForUpdate(jobId)
                .orElse(null);

        if (job == null) {
            return Optional.empty();
        }

        Instant now = Instant.now();

        if (!job.getStatus().isExecutable()) {
            return Optional.empty();
        }

        // Validate pending lifecycle action.

        if (job.getRequestedAction() != null) {

            log.warn(
                    "Skipping job with unresolved lifecycle action: "
                            + "jobId={}, action={}",
                    jobId,
                    job.getRequestedAction());

            return Optional.empty();
        }

        // Validate execution schedule.

        if (job.getNextExecutionAt() != null
                && job.getNextExecutionAt().isAfter(now)) {

            return Optional.empty();
        }

        // Validate provider runtime configuration.

        var provider = runtimeConfiguration
                .getProvider(job.getProvider());

        if (provider == null || !provider.enabled()) {
            return Optional.empty();
        }

        // =================================================
        // FIND NEXT INCOMPLETE STEP
        // =================================================

        List<JobStepEntity> steps = stepRepository
                .findAllByJobIdOrderByStepOrderAsc(jobId);

        JobStepEntity candidate = steps.stream()
                .filter(step -> !step.getStatus().isSuccessful())
                .findFirst()
                .orElse(null);

        if (candidate == null) {

            markManualRecovery(
                    job,
                    null,
                    "INVALID_JOB_STEP_STATE",
                    "No incomplete execution step found",
                    now);

            return Optional.empty();
        }

        JobStepEntity step = stepRepository
                .findStepForUpdate(
                        jobId,
                        candidate.getStepName())
                .orElse(null);

        if (step == null) {

            markManualRecovery(
                    job,
                    null,
                    "JOB_STEP_NOT_FOUND",
                    "Execution step is unavailable",
                    now);

            return Optional.empty();
        }

        if (!isStepExecutable(step)) {

            markManualRecovery(
                    job,
                    step,
                    "INVALID_STEP_STATE",
                    "Step is not executable: " + step.getStatus(),
                    now);

            return Optional.empty();
        }

        if (step.getNextRetryAt() != null
                && step.getNextRetryAt().isAfter(now)) {

            return Optional.empty();
        }

        // =================================================
        // VALIDATE JOB DEFINITION
        // =================================================

        JobDefinition definition = registry
                .findDefinition(
                        job.getJobType(),
                        job.getJobVersion())
                .orElse(null);

        if (definition == null) {

            markManualRecovery(
                    job,
                    step,
                    "JOB_HANDLER_UNAVAILABLE",
                    "Registered job definition is unavailable",
                    now);

            return Optional.empty();
        }

        if (!definition.enabled()) {
            return Optional.empty();
        }

        if (!definition.isSupportedExecutionType()) {

            markManualRecovery(
                    job,
                    step,
                    "UNSUPPORTED_EXECUTION_TYPE",
                    "Job execution type is not supported",
                    now);

            return Optional.empty();
        }

        boolean stepExists = definition.steps()
                .stream()
                .anyMatch(item -> Objects.equals(
                        item.stepName(),
                        step.getStepName()));

        if (!stepExists) {

            markManualRecovery(
                    job,
                    step,
                    "STEP_HANDLER_UNAVAILABLE",
                    "Registered step definition is unavailable",
                    now);

            return Optional.empty();
        }

        // =================================================
        // VALIDATE RECOVERY MODE
        // =================================================

        boolean recovering =
                Boolean.TRUE.equals(step.getRecoveryPending());

        if (recovering
                && step.getRecoveryStrategy()
                        != JobRecoveryStrategy.RECONCILE) {

            markManualRecovery(
                    job,
                    step,
                    "INVALID_RECOVERY_STRATEGY",
                    "Recovery mode requires RECONCILE strategy",
                    now);

            return Optional.empty();
        }

        // =================================================
        // VALIDATE EXECUTION DEADLINE
        // =================================================

        long timeoutSeconds = Math.max(
                1L,
                Objects.requireNonNullElse(
                        step.getTimeoutSeconds(),
                        120L));

        Instant deadline = now.plusSeconds(timeoutSeconds);

        Instant waitingDeadline = getWaitingDeadline(step);

        if (waitingDeadline != null) {

            if (!now.isBefore(waitingDeadline)) {

                markManualRecovery(
                        job,
                        step,
                        "WAITING_TIMEOUT",
                        "Maximum waiting duration exceeded",
                        now);

                return Optional.empty();
            }

            if (waitingDeadline.isBefore(deadline)) {
                deadline = waitingDeadline;
            }
        }

        // =================================================
        // GENERATE FENCING TOKEN
        // =================================================

        long fencingToken = Objects.requireNonNullElse(
                job.getFencingToken(),
                0L) + 1L;

        // =================================================
        // VALIDATE RESOURCE OWNERSHIP
        // =================================================

        String lockKey = job.getResourceLockKey();

        boolean hasLockKey =
                lockKey != null && !lockKey.isBlank();

        if (definition.resourceLockRequired()
                && !hasLockKey) {

            markManualRecovery(
                    job,
                    step,
                    "RESOURCE_LOCK_KEY_MISSING",
                    "Required resource lock key is missing",
                    now);

            return Optional.empty();
        }

        if (hasLockKey) {

            var resourceLock = lockRepository
                    .findByLockKeyForUpdate(lockKey)
                    .orElse(null);

            if (resourceLock == null
                    || !Objects.equals(
                            resourceLock.getOwnerJobId(),
                            jobId)) {

                markManualRecovery(
                        job,
                        step,
                        "RESOURCE_LOCK_LOST",
                        "Job no longer owns its resource lock",
                        now);

                return Optional.empty();
            }

            resourceLock.setProcessorId(processorId);
            resourceLock.setFencingToken(fencingToken);
        }

        // =================================================
        // UPDATE JOB OWNERSHIP
        // =================================================

        job.setStatus(JobStatus.RUNNING);
        job.setProcessorId(processorId);
        job.setFencingToken(fencingToken);
        job.setCurrentStep(step.getStepName());
        job.setLastHeartbeatAt(now);

        job.setLeaseUntil(
                now.plus(
                        properties.getProcessor()
                                .getLeaseDuration()));

        job.setNextExecutionAt(null);
        job.setCompletedAt(null);

        if (job.getStartedAt() == null) {
            job.setStartedAt(now);
        }

        // =================================================
        // UPDATE STEP
        // =================================================

        boolean polling =
                step.getStatus() == JobStepStatus.WAITING;

        if (polling) {

            step.setPollCount(
                    Objects.requireNonNullElse(
                            step.getPollCount(),
                            0) + 1);
        }

        int attemptNumber = Objects.requireNonNullElse(
                step.getAttemptCount(),
                0) + 1;

        step.setStatus(JobStepStatus.RUNNING);
        step.setAttemptCount(attemptNumber);
        step.setStartedAt(now);
        step.setCompletedAt(null);
        step.setDurationMs(null);
        step.setNextRetryAt(null);

        // =================================================
        // CREATE EXECUTION ATTEMPT
        // =================================================

        JobAttemptEntity attempt = JobAttemptEntity.builder()

                .jobId(jobId)
                .stepName(step.getStepName())
                .attemptNumber(attemptNumber)
                .processorId(processorId)
                .fencingToken(fencingToken)
                .status(JobAttemptStatus.RUNNING)
                .startedAt(now)

                .metadata(Map.of(
                        "recovering", recovering,
                        "polling", polling,
                        "deadline", deadline.toString()))

                .build();

        attemptRepository.save(attempt);

        logService.info(
                jobId,
                "Step claimed: "
                        + step.getStepName()
                        + ", attempt=" + attemptNumber
                        + ", recovering=" + recovering);

        // =================================================
        // PREVIOUS STEP OUTPUT
        // =================================================

        Map<String, Object> previousOutput = steps.stream()

                .filter(item ->
                        item.getStepOrder() < step.getStepOrder()
                                && item.getStatus().isSuccessful())

                .reduce((first, second) -> second)

                .map(JobStepEntity::getOutputPayload)

                .orElse(Map.of());

        // =================================================
        // BUILD EXECUTION CLAIM
        // =================================================

        JobExecutionClaim executionClaim =
                JobExecutionClaim.builder()

                        .jobId(jobId)
                        .jobType(job.getJobType())
                        .jobVersion(job.getJobVersion())

                        .provider(job.getProvider())
                        .accountId(job.getAccountId())

                        .resourceId(job.getResourceId())
                        .resourceName(job.getResourceName())
                        .resourceLockKey(job.getResourceLockKey())

                        .stepName(step.getStepName())
                        .stepOrder(step.getStepOrder())
                        .attemptNumber(attemptNumber)

                        .processorId(processorId)
                        .fencingToken(fencingToken)

                        .idempotencyKey(step.getIdempotencyKey())
                        .externalOperationId(
                                step.getExternalOperationId())

                        .recoveryStrategy(
                                step.getRecoveryStrategy())

                        .recovering(recovering)

                        .timeoutSeconds(timeoutSeconds)
                        .startedAt(now)
                        .deadline(deadline)

                        .input(JobPayloadUtils.mutableCopy(
                                job.getInputPayload()))

                        .state(JobPayloadUtils.mutableCopy(
                                job.getContextPayload()))

                        .previousStepOutput(
                                JobPayloadUtils.mutableCopy(
                                        previousOutput))

                        .build();

        // =================================================
        // PUBLISH SSE EVENTS
        // =================================================

        publishClaimEvents(job, step, executionClaim);

        return Optional.of(executionClaim);
    }

    // =====================================================
    // RENEW EXECUTION LEASE
    // =====================================================

    @Transactional
    public boolean renewLease(JobExecutionClaim claim) {

        if (claim == null) {
            return false;
        }

        JobEntity job = jobRepository
                .findByJobIdForUpdate(claim.jobId())
                .orElse(null);

        Instant now = Instant.now();

        if (job == null
                || job.getStatus() != JobStatus.RUNNING
                || !Objects.equals(
                        claim.processorId(),
                        job.getProcessorId())
                || !Objects.equals(
                        claim.fencingToken(),
                        job.getFencingToken())
                || !Objects.equals(
                        claim.stepName(),
                        job.getCurrentStep())
                || job.getLeaseUntil() == null
                || !job.getLeaseUntil().isAfter(now)) {

            return false;
        }

        if (claim.deadline() != null
                && !now.isBefore(claim.deadline())) {

            return false;
        }

        job.setLastHeartbeatAt(now);

        job.setLeaseUntil(
                now.plus(
                        properties.getProcessor()
                                .getLeaseDuration()));

        // No SSE notification for lease renewals.

        return true;
    }

    // =====================================================
    // STEP VALIDATION
    // =====================================================

    private boolean isStepExecutable(JobStepEntity step) {

        return step.getStatus() == JobStepStatus.PENDING
                || step.getStatus() == JobStepStatus.WAITING
                || step.getStatus() == JobStepStatus.RETRY_SCHEDULED;
    }

    // =====================================================
    // WAITING DEADLINE
    // =====================================================

    private Instant getWaitingDeadline(JobStepEntity step) {

        if (step.getWaitingSince() == null) {
            return null;
        }

        long maxWaitingSeconds = Math.max(
                1L,
                Objects.requireNonNullElse(
                        step.getMaxWaitingSeconds(),
                        600L));

        return step.getWaitingSince()
                .plusSeconds(maxWaitingSeconds);
    }

    // =====================================================
    // MANUAL RECOVERY
    // =====================================================

    private void markManualRecovery(
            JobEntity job,
            JobStepEntity step,
            String errorCode,
            String reason,
            Instant now) {

        job.setStatus(JobStatus.RECOVERY_REQUIRED);
        job.setErrorCode(errorCode);
        job.setErrorMessage(reason);

        job.setNextExecutionAt(null);
        job.setProcessorId(null);
        job.setLeaseUntil(null);
        job.setLastHeartbeatAt(now);

        job.setRequestedAction(null);
        job.setActionRequestedAt(null);

        if (step != null
                && !step.getStatus().isSuccessful()) {

            job.setCurrentStep(step.getStepName());

            step.setStatus(JobStepStatus.RECOVERY_REQUIRED);

            step.setRecoveryPending(true);
            step.setNextRetryAt(null);
            step.setCompletedAt(now);

            step.setErrorCode(errorCode);
            step.setErrorMessage(reason);

            step.setLastRecoveryAt(now);
            step.setRecoveryReason(reason);
        }

        // Retain the logical resource lock.

        logService.warn(
                job.getJobId(),
                "Manual recovery required: " + reason);

        log.warn(
                "Job claim rejected: jobId={}, errorCode={}, reason={}",
                job.getJobId(),
                errorCode,
                reason);

        publishRecoveryEvents(job, step);
    }

    // =====================================================
    // SSE CLAIM EVENTS
    // =====================================================

    private void publishClaimEvents(
            JobEntity job,
            JobStepEntity step,
            JobExecutionClaim claim) {

        try {

            sseEventPublisher.publishJobState(job);

            sseEventPublisher.publishStep(
                    JobSseEventType.JOB_STEP_UPDATED,
                    job,
                    step);

            sseEventPublisher.publish(
                    JobSseEventType.JOB_ATTEMPT_UPDATED,
                    job.getJobId(),
                    job.getProvider(),
                    step.getStepName(),
                    claim.processorId(),
                    Map.of(
                            "attemptNumber", claim.attemptNumber(),
                            "status", JobAttemptStatus.RUNNING.name(),
                            "fencingToken", claim.fencingToken(),
                            "recovering", claim.recovering(),
                            "refreshRequired", true));

            sseEventPublisher.publishQueueUpdated(job);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish claim SSE events: jobId={}",
                    job.getJobId(),
                    exception);
        }
    }

    // =====================================================
    // SSE RECOVERY EVENTS
    // =====================================================

    private void publishRecoveryEvents(
            JobEntity job,
            JobStepEntity step) {

        try {

            if (step != null) {

                sseEventPublisher.publishStep(
                        JobSseEventType.JOB_STEP_UPDATED,
                        job,
                        step);
            }

            sseEventPublisher.publishJobState(job);

            sseEventPublisher.publishQueueUpdated(job);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish recovery SSE events: jobId={}",
                    job.getJobId(),
                    exception);
        }
    }
}