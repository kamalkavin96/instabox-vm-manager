package com.kamalkavin96.backend.jobengine.services;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.core.JobRetryPolicy;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.entity.*;
import com.kamalkavin96.backend.jobengine.enums.*;
import com.kamalkavin96.backend.jobengine.processor.JobProgressCalculator;
import com.kamalkavin96.backend.jobengine.repository.*;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleService;
import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleRegistry;
import com.kamalkavin96.backend.jobengine.utils.JobPayloadUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobExecutionTransactionService {

    private final JobRepository jobRepository;
    private final JobStepRepository jobStepRepository;
    private final JobAttemptRepository jobAttemptRepository;
    private final JobResourceLockRepository jobResourceLockRepository;

    private final JobResourceLockService resourceLockService;
    private final JobOutboxService outboxService;
    private final JobLogService jobLogService;
    private final JobProgressCalculator progressCalculator;
    private final JobRuntimeConfiguration runtimeConfiguration;
    private final JobManagementTransactionService jobManagementTransactionService;
    private final JobSseEventPublisher sseEventPublisher;

    private final JobLifecycleService jobLifecycleService;
    private final JobLifecycleRegistry jobLifecycleRegistry;

    // =====================================================
    // COMPLETE EXECUTION
    // =====================================================

    @Transactional
    public boolean complete(
            JobExecutionClaim claim,
            JobStepResult result) {

        JobEntity job = jobRepository
                .findByJobIdForUpdate(claim.jobId())
                .orElse(null);

        Instant now = Instant.now();

        if (!isValidOwnership(job, claim, now)) {

            log.warn(
                    "Ignoring stale execution result: jobId={}, step={}, fencingToken={}",
                    claim.jobId(),
                    claim.stepName(),
                    claim.fencingToken());

            return false;
        }

        JobStepEntity step = jobStepRepository
                .findStepForUpdate(
                        claim.jobId(),
                        claim.stepName())
                .orElse(null);

        if (step == null
                || step.getStatus() != JobStepStatus.RUNNING
                || !Objects.equals(
                        step.getAttemptCount(),
                        claim.attemptNumber())) {

            return false;
        }

        JobAttemptEntity attempt = jobAttemptRepository
                .findByJobIdAndStepNameAndAttemptNumber(
                        claim.jobId(),
                        claim.stepName(),
                        claim.attemptNumber())
                .orElse(null);

        if (attempt == null
                || attempt.getStatus() != JobAttemptStatus.RUNNING
                || !Objects.equals(
                        attempt.getFencingToken(),
                        claim.fencingToken())) {

            return false;
        }

        if (result == null) {

            result = JobStepResult.recoveryRequired(
                    "Execution returned no result");
        }

        if (result.externalOperationId() != null) {

            step.setExternalOperationId(
                    result.externalOperationId());
        }

        job.setContextPayload(
                JobPayloadUtils.merge(
                        job.getContextPayload(),
                        result.stateUpdates()));

        step.setOutputPayload(
                JobPayloadUtils.merge(
                        step.getOutputPayload(),
                        result.output()));

        attempt.setCompletedAt(now);

        long duration = Math.max(
                0L,
                Duration.between(
                        attempt.getStartedAt(),
                        now).toMillis());

        attempt.setDurationMs(duration);
        step.setDurationMs(duration);

        if (claim.deadline() != null
                && !now.isBefore(claim.deadline())) {

            result = JobStepResult.recoveryRequired(
                    "Execution deadline exceeded before result commit");
        }

        switch (result.outcome()) {

            case SUCCESS, SKIPPED ->
                    handleSuccess(
                            job,
                            step,
                            attempt,
                            result,
                            now);

            case WAITING ->
                    handleWaiting(
                            job,
                            step,
                            attempt,
                            claim,
                            result,
                            now);

            case RETRY ->
                    handleRetry(
                            job,
                            step,
                            attempt,
                            claim,
                            result,
                            now);

            case FAILURE ->
                    handleFailure(
                            job,
                            step,
                            attempt,
                            result,
                            now);

            case RECOVERY_REQUIRED ->
                    handleRecoveryRequired(
                            job,
                            step,
                            attempt,
                            result,
                            now);
        }

        applyRequestedAction(job, now);

        clearExecutionOwnership(job, claim, now);

        publishExecutionEvents(
                job,
                step,
                attempt,
                claim);

        return true;
    }

    // =====================================================
    // SUCCESS / SKIPPED
    // =====================================================

    private void handleSuccess(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobStepResult result,
            Instant now) {

        step.setStatus(
                result.outcome() == JobStepOutcome.SKIPPED
                        ? JobStepStatus.SKIPPED
                        : JobStepStatus.COMPLETED);

        step.setCompletedAt(now);
        step.setNextRetryAt(null);
        step.setWaitingSince(null);
        step.setRecoveryPending(false);
        step.setErrorCode(null);
        step.setErrorMessage(null);

        attempt.setStatus(JobAttemptStatus.COMPLETED);
        attempt.setErrorCode(null);
        attempt.setErrorMessage(null);

        job.setErrorCode(null);
        job.setErrorMessage(null);

        job.setOutputPayload(
                JobPayloadUtils.merge(
                        job.getOutputPayload(),
                        result.output()));

        List<JobStepEntity> steps = jobStepRepository
                .findAllByJobIdOrderByStepOrderAsc(
                        job.getJobId());

        job.setProgress(
                progressCalculator.calculateProgress(steps));

        job.setCompletedSteps(
                progressCalculator.calculateCompletedSteps(steps));

        // =================================================
        // ALL JOB STEPS COMPLETED
        // =================================================

        if (progressCalculator.isCompleted(steps)) {

            JobStatus previousStatus = job.getStatus();

            job.setStatus(JobStatus.COMPLETED);
            job.setProgress(100);
            job.setCompletedAt(now);
            job.setCurrentStep(null);
            job.setNextExecutionAt(null);

            // Execute provider-specific lifecycle finalization.
            // This participates in the current transaction.

            jobLifecycleService.onStatusChanged(
                    job,
                    previousStatus);

            // Release resource ownership only after
            // lifecycle finalization succeeds.

            resourceLockService.releaseByJobId(
                    job.getJobId());

            jobLogService.info(
                    job.getJobId(),
                    "Job completed successfully");

            return;
        }

        // =================================================
        // FIND NEXT STEP
        // =================================================

        JobStepEntity nextStep = steps.stream()

                .filter(item ->
                        !item.getStatus().isSuccessful())

                .findFirst()

                .orElseThrow();

        job.setStatus(JobStatus.QUEUED);

        job.setCurrentStep(
                nextStep.getStepName());

        job.setNextExecutionAt(now);

        // =================================================
        // SCHEDULE NEXT STEP
        // =================================================

        outboxService.enqueue(
                job,
                JobEventType.JOB_READY,
                now);

        jobLogService.info(
                job.getJobId(),
                "Step completed: " + step.getStepName());
    }

    // =====================================================
    // WAITING
    // =====================================================

    private void handleWaiting(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobExecutionClaim claim,
            JobStepResult result,
            Instant now) {

        if (step.getWaitingSince() == null) {

            step.setWaitingSince(now);
        }

        Instant waitingDeadline = step.getWaitingSince()

                .plusSeconds(
                        Math.max(
                                1L,
                                defaultLong(
                                        step.getMaxWaitingSeconds())));

        // =================================================
        // CHECK WAITING TIMEOUT
        // =================================================

        if (!now.isBefore(waitingDeadline)) {

            markManualRecovery(
                    job,
                    step,
                    attempt,
                    "WAITING_TIMEOUT",
                    "Maximum waiting duration exceeded",
                    now);

            return;
        }

        // =================================================
        // CALCULATE NEXT EXECUTION
        // =================================================

        Instant nextExecution = normalizeNextExecution(
                result.nextExecutionAt(),
                now);

        if (nextExecution.isAfter(waitingDeadline)) {

            nextExecution = waitingDeadline;
        }

        // =================================================
        // UPDATE STEP STATE
        // =================================================

        step.setStatus(JobStepStatus.WAITING);

        step.setNextRetryAt(nextExecution);

        step.setRecoveryPending(
                claim.recovering()
                        || Boolean.TRUE.equals(
                                step.getRecoveryPending()));

        // =================================================
        // UPDATE ATTEMPT STATE
        // =================================================

        attempt.setStatus(JobAttemptStatus.WAITING);

        // =================================================
        // UPDATE JOB STATE
        // =================================================

        job.setStatus(JobStatus.WAITING);

        job.setNextExecutionAt(nextExecution);

        // =================================================
        // SCHEDULE NEXT EXECUTION
        // =================================================

        outboxService.enqueue(
                job,
                JobEventType.JOB_READY,
                nextExecution);

        jobLogService.info(
                job.getJobId(),
                "Step waiting: " + step.getStepName());
    }

    // =====================================================
    // RETRY
    // =====================================================

    private void handleRetry(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobExecutionClaim claim,
            JobStepResult result,
            Instant now) {

        boolean retryAllowed =
                claim.recovering()
                        || step.getRecoveryStrategy()
                                == JobRecoveryStrategy.RETRY_SAFE;

        if (!retryAllowed) {

            handleRecoveryRequired(
                    job,
                    step,
                    attempt,
                    result,
                    now);

            return;
        }

        scheduleRetry(
                job,
                step,
                attempt,
                result,
                claim.recovering(),
                now);
    }

    // =====================================================
    // SCHEDULE RETRY
    // =====================================================

    private void scheduleRetry(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobStepResult result,
            boolean recovering,
            Instant now) {

        JobRetryPolicy retryPolicy =
                restoreRetryPolicy(step);

        int failedAttempts =
                defaultInt(step.getRetryCount()) + 1;

        step.setRetryCount(failedAttempts);

        int totalRetries =
                defaultInt(job.getRetryCount()) + 1;

        job.setRetryCount(totalRetries);

        boolean retryEnabled =
                runtimeConfiguration.isRetryEnabled();

        // =================================================
        // VALIDATE RETRY POLICY
        // =================================================

        if (!retryEnabled

                || !retryPolicy.canRetry(failedAttempts)

                || (job.getMaxRetries() != null
                        && totalRetries > job.getMaxRetries())) {

            markManualRecovery(
                    job,
                    step,
                    attempt,
                    retryEnabled
                            ? "RETRY_EXHAUSTED"
                            : "RETRY_DISABLED",
                    retryEnabled
                            ? "Maximum retry attempts exceeded"
                            : "Automatic retry is disabled",
                    now);

            return;
        }

        // =================================================
        // CALCULATE RETRY DELAY
        // =================================================

        Instant nextExecution =
                result.nextExecutionAt() != null

                        ? result.nextExecutionAt()

                        : now.plus(
                                retryPolicy.calculateDelay(
                                        failedAttempts));

        nextExecution = normalizeNextExecution(
                nextExecution,
                now);

        // =================================================
        // CHECK WAITING DEADLINE
        // =================================================

        if (step.getWaitingSince() != null) {

            Instant waitingDeadline = step.getWaitingSince()

                    .plusSeconds(
                            Math.max(
                                    1L,
                                    defaultLong(
                                            step.getMaxWaitingSeconds())));

            if (!nextExecution.isBefore(waitingDeadline)) {

                markManualRecovery(
                        job,
                        step,
                        attempt,
                        "WAITING_TIMEOUT",
                        "Retry would exceed waiting deadline",
                        now);

                return;
            }
        }

        String errorCode =
                errorCode(
                        result,
                        "RETRYABLE_ERROR");

        String errorMessage =
                truncate(result.message());

        // =================================================
        // UPDATE STEP STATE
        // =================================================

        step.setStatus(
                JobStepStatus.RETRY_SCHEDULED);

        step.setNextRetryAt(nextExecution);

        step.setRecoveryPending(recovering);

        step.setErrorCode(errorCode);

        step.setErrorMessage(errorMessage);

        // =================================================
        // UPDATE ATTEMPT STATE
        // =================================================

        attempt.setStatus(JobAttemptStatus.FAILED);

        attempt.setErrorCode(errorCode);

        attempt.setErrorMessage(errorMessage);

        // =================================================
        // UPDATE JOB STATE
        // =================================================

        job.setStatus(JobStatus.RETRY_SCHEDULED);

        job.setNextExecutionAt(nextExecution);

        job.setErrorCode(errorCode);

        job.setErrorMessage(errorMessage);

        // =================================================
        // SCHEDULE RETRY EVENT
        // =================================================

        outboxService.enqueue(
                job,
                recovering
                        ? JobEventType.JOB_RECOVERY_READY
                        : JobEventType.JOB_RETRY_READY,
                nextExecution);

        jobLogService.warn(
                job.getJobId(),
                "Step retry scheduled: "
                        + step.getStepName()
                        + ", recovering=" + recovering);
    }

    // =====================================================
    // DEFINITIVE FAILURE
    // =====================================================

    private void handleFailure(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobStepResult result,
            Instant now) {

        String errorCode =
                errorCode(
                        result,
                        "STEP_FAILED");

        String errorMessage =
                truncate(result.message());

        // =================================================
        // LIFECYCLE-MANAGED JOB FAILURE
        // =================================================

        /*
         * Lifecycle-managed jobs may have already performed
         * provider-side mutations.
         *
         * Example:
         *
         * - Original machine deleted.
         * - Replacement machine created.
         * - Database replacement incomplete.
         *
         * Releasing the resource lock in these situations
         * could allow another job to modify the resource.
         *
         * Therefore, retain ownership and require recovery.
         */

        if (jobLifecycleRegistry.exists(
                job.getJobType(),
                job.getJobVersion())) {

            markManualRecovery(
                    job,
                    step,
                    attempt,
                    errorCode,
                    errorMessage,
                    now);

            return;
        }

        JobStatus previousStatus =
                job.getStatus();

        // =================================================
        // UPDATE STEP STATE
        // =================================================

        step.setStatus(JobStepStatus.FAILED);

        step.setCompletedAt(now);

        step.setNextRetryAt(null);

        step.setRecoveryPending(false);

        step.setErrorCode(errorCode);

        step.setErrorMessage(errorMessage);

        // =================================================
        // UPDATE ATTEMPT STATE
        // =================================================

        attempt.setStatus(JobAttemptStatus.FAILED);

        attempt.setErrorCode(errorCode);

        attempt.setErrorMessage(errorMessage);

        // =================================================
        // UPDATE JOB STATE
        // =================================================

        job.setStatus(JobStatus.FAILED);

        job.setCompletedAt(now);

        job.setNextExecutionAt(null);

        job.setErrorCode(errorCode);

        job.setErrorMessage(errorMessage);

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // =================================================
        // RELEASE RESOURCE LOCK
        // =================================================

        resourceLockService.releaseByJobId(
                job.getJobId());

        jobLogService.error(
                job.getJobId(),
                "Job failed: " + errorMessage);
    }

    // =====================================================
    // AUTOMATIC RECOVERY
    // =====================================================

    private void handleRecoveryRequired(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobStepResult result,
            Instant now) {

        // =================================================
        // CHECK GLOBAL RECOVERY CONFIGURATION
        // =================================================

        if (!runtimeConfiguration.isRecoveryEnabled()) {

            markManualRecovery(
                    job,
                    step,
                    attempt,
                    "RECOVERY_DISABLED",
                    truncate(result.message()),
                    now);

            return;
        }

        // =================================================
        // RESOLVE STEP RECOVERY STRATEGY
        // =================================================

        JobRecoveryStrategy strategy =
                step.getRecoveryStrategy();

        if (strategy == null) {

            strategy = JobRecoveryStrategy.MANUAL;
        }

        // =================================================
        // EXECUTE RECOVERY STRATEGY
        // =================================================

        switch (strategy) {

            case RETRY_SAFE ->

                    scheduleRetry(
                            job,
                            step,
                            attempt,
                            result,
                            false,
                            now);

            case RECONCILE ->

                    scheduleRetry(
                            job,
                            step,
                            attempt,
                            result,
                            true,
                            now);

            case MANUAL ->

                    markManualRecovery(
                            job,
                            step,
                            attempt,
                            errorCode(
                                    result,
                                    "MANUAL_RECOVERY_REQUIRED"),
                            truncate(result.message()),
                            now);
        }
    }

    // =====================================================
    // MANUAL RECOVERY
    // =====================================================

    private void markManualRecovery(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            String errorCode,
            String errorMessage,
            Instant now) {

        // =================================================
        // UPDATE STEP STATE
        // =================================================

        step.setStatus(
                JobStepStatus.RECOVERY_REQUIRED);

        step.setRecoveryPending(true);

        step.setCompletedAt(now);

        step.setNextRetryAt(null);

        step.setErrorCode(errorCode);

        step.setErrorMessage(
                truncate(errorMessage));

        // =================================================
        // UPDATE ATTEMPT STATE
        // =================================================

        attempt.setStatus(
                JobAttemptStatus.RECOVERY_REQUIRED);

        attempt.setErrorCode(errorCode);

        attempt.setErrorMessage(
                truncate(errorMessage));

        // =================================================
        // CAPTURE PREVIOUS JOB STATUS
        // =================================================

        JobStatus previousStatus =
                job.getStatus();

        // =================================================
        // UPDATE JOB STATE
        // =================================================

        job.setStatus(
                JobStatus.RECOVERY_REQUIRED);

        job.setNextExecutionAt(null);

        job.setErrorCode(errorCode);

        job.setErrorMessage(
                truncate(errorMessage));

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // =================================================
        // PRESERVE RESOURCE OWNERSHIP
        // =================================================

        /*
         * Do not release the resource lock.
         *
         * The resource remains owned by this job until
         * recovery or safe reconciliation is completed.
         */

        jobLogService.warn(
                job.getJobId(),
                "Manual recovery required: "
                        + errorMessage);
    }

    // =====================================================
    // OWNERSHIP VALIDATION
    // =====================================================

    private boolean isValidOwnership(
            JobEntity job,
            JobExecutionClaim claim,
            Instant now) {

        return job != null

                && job.getStatus() == JobStatus.RUNNING

                && Objects.equals(
                        job.getProcessorId(),
                        claim.processorId())

                && Objects.equals(
                        job.getFencingToken(),
                        claim.fencingToken())

                && Objects.equals(
                        job.getCurrentStep(),
                        claim.stepName())

                && job.getLeaseUntil() != null

                && job.getLeaseUntil().isAfter(now);
    }

    // =====================================================
    // CLEAR EXECUTION OWNERSHIP
    // =====================================================

    private void clearExecutionOwnership(
            JobEntity job,
            JobExecutionClaim claim,
            Instant now) {

        job.setProcessorId(null);

        job.setLeaseUntil(null);

        job.setLastHeartbeatAt(now);

        // =================================================
        // TERMINAL JOBS DO NOT REQUIRE PROCESSOR CLEANUP
        // ON THE RESOURCE LOCK
        // =================================================

        if (job.getStatus().isTerminal()
                || job.getResourceLockKey() == null) {

            return;
        }

        // =================================================
        // CLEAR PROCESSOR OWNERSHIP
        // PRESERVE LOGICAL JOB OWNERSHIP
        // =================================================

        jobResourceLockRepository

                .findByLockKeyForUpdate(
                        job.getResourceLockKey())

                .filter(lock ->
                        Objects.equals(
                                lock.getOwnerJobId(),
                                job.getJobId()))

                .filter(lock ->
                        Objects.equals(
                                lock.getFencingToken(),
                                claim.fencingToken()))

                .ifPresent(lock ->
                        lock.setProcessorId(null));
    }

    // =====================================================
    // RESTORE RETRY POLICY
    // =====================================================

    private JobRetryPolicy restoreRetryPolicy(
            JobStepEntity step) {

        Map<String, Object> policy =
                step.getRetryPolicy();

        if (policy == null || policy.isEmpty()) {

            return JobRetryPolicy.defaults();
        }

        return JobRetryPolicy.builder()

                .maxAttempts(
                        Math.max(
                                1,
                                number(
                                        policy,
                                        "maxAttempts",
                                        3)
                                        .intValue()))

                .initialDelay(
                        Duration.ofMillis(
                                Math.max(
                                        1L,
                                        number(
                                                policy,
                                                "initialDelayMs",
                                                5000L)
                                                .longValue())))

                .maxDelay(
                        Duration.ofMillis(
                                Math.max(
                                        1L,
                                        number(
                                                policy,
                                                "maxDelayMs",
                                                300000L)
                                                .longValue())))

                .multiplier(
                        Math.max(
                                1.0,
                                number(
                                        policy,
                                        "multiplier",
                                        2.0)
                                        .doubleValue()))

                .jitter(
                        Boolean.TRUE.equals(
                                policy.getOrDefault(
                                        "jitter",
                                        true)))

                .build();
    }

    // =====================================================
    // LIFECYCLE ACTIONS
    // =====================================================

    private void applyRequestedAction(
            JobEntity job,
            Instant now) {

        JobControlAction action =
                job.getRequestedAction();

        if (action == null) {

            return;
        }

        // =================================================
        // CLEAR REQUEST FOR TERMINAL JOB
        // =================================================

        if (job.getStatus().isTerminal()) {

            jobManagementTransactionService
                    .clearRequestedAction(job);

            return;
        }

        // =================================================
        // RECOVERY TAKES PRIORITY
        // =================================================

        if (job.getStatus()
                == JobStatus.RECOVERY_REQUIRED) {

            jobManagementTransactionService
                    .clearRequestedAction(job);

            jobLogService.warn(
                    job.getJobId(),
                    "Requested action superseded by recovery requirement");

            return;
        }

        // =================================================
        // CHECK EXECUTABLE STATE
        // =================================================

        if (!job.getStatus().isExecutable()) {

            return;
        }

        // =================================================
        // APPLY REQUESTED ACTION
        // =================================================

        switch (action) {

            case PAUSE -> {

                jobManagementTransactionService
                        .pauseAtBoundary(
                                job,
                                now);

                jobLogService.info(
                        job.getJobId(),
                        "Job paused at execution boundary");
            }

            case CANCEL -> {

                List<JobStepEntity> steps =
                        jobStepRepository
                                .findAllByJobIdOrderByStepOrderAsc(
                                        job.getJobId());

                if (!steps.isEmpty()

                        && jobManagementTransactionService
                                .canCancelSafely(steps)) {

                    jobManagementTransactionService
                            .cancelAtBoundary(
                                    job,
                                    steps,
                                    now);

                } else {

                    /*
                     * Cancellation cannot be safely confirmed.
                     * Pause the job for operator intervention.
                     */

                    jobManagementTransactionService
                            .pauseAtBoundary(
                                    job,
                                    now);

                    jobLogService.warn(
                            job.getJobId(),
                            "Cancellation could not be confirmed safely. "
                                    + "Job paused for operator intervention");
                }
            }

            default ->

                    jobManagementTransactionService
                            .clearRequestedAction(job);
        }
    }

    // =====================================================
    // SSE EXECUTION EVENTS
    // =====================================================

    private void publishExecutionEvents(
            JobEntity job,
            JobStepEntity step,
            JobAttemptEntity attempt,
            JobExecutionClaim claim) {

        try {

            // =============================================
            // STEP STATUS EVENT
            // =============================================

            sseEventPublisher.publishStep(

                    step.getStatus().isSuccessful()

                            ? JobSseEventType.JOB_STEP_COMPLETED

                            : JobSseEventType.JOB_STEP_UPDATED,

                    job,

                    step);

            // =============================================
            // JOB STATUS EVENT
            // =============================================

            sseEventPublisher.publishJobState(job);

            // =============================================
            // JOB PROGRESS EVENT
            // =============================================

            sseEventPublisher.publishJob(

                    JobSseEventType.JOB_PROGRESS_UPDATED,

                    job);

            // =============================================
            // ATTEMPT STATUS EVENT
            // =============================================

            sseEventPublisher.publish(

                    JobSseEventType.JOB_ATTEMPT_UPDATED,

                    job.getJobId(),

                    job.getProvider(),

                    step.getStepName(),

                    claim.processorId(),

                    Map.of(

                            "attemptNumber",
                            claim.attemptNumber(),

                            "status",
                            attempt.getStatus().name(),

                            "durationMs",
                            defaultLong(
                                    attempt.getDurationMs()),

                            "fencingToken",
                            claim.fencingToken(),

                            "refreshRequired",
                            true));

            // =============================================
            // QUEUE UPDATED EVENT
            // =============================================

            sseEventPublisher.publishQueueUpdated(job);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish execution SSE events: jobId={}, step={}",
                    job.getJobId(),
                    step.getStepName(),
                    exception);
        }
    }

    // =====================================================
    // UTILITIES
    // =====================================================

    private Number number(
            Map<String, Object> map,
            String key,
            Number defaultValue) {

        Object value = map.get(key);

        return value instanceof Number number

                ? number

                : defaultValue;
    }

    // =====================================================
    // NORMALIZE NEXT EXECUTION TIME
    // =====================================================

    private Instant normalizeNextExecution(
            Instant requested,
            Instant now) {

        Instant minimum =
                now.plusSeconds(1);

        return requested == null
                || requested.isBefore(minimum)

                        ? minimum

                        : requested;
    }

    // =====================================================
    // RESOLVE ERROR CODE
    // =====================================================

    private String errorCode(
            JobStepResult result,
            String defaultCode) {

        return result.errorCode() == null
                || result.errorCode().isBlank()

                        ? defaultCode

                        : result.errorCode();
    }

    // =====================================================
    // TRUNCATE ERROR MESSAGE
    // =====================================================

    private String truncate(String value) {

        if (value == null) {

            return null;
        }

        return value.length() > 4000

                ? value.substring(0, 4000)

                : value;
    }

    // =====================================================
    // NULL-SAFE INTEGER
    // =====================================================

    private int defaultInt(Integer value) {

        return value == null

                ? 0

                : value;
    }

    // =====================================================
    // NULL-SAFE LONG
    // =====================================================

    private long defaultLong(Long value) {

        return value == null

                ? 0L

                : value;
    }
}