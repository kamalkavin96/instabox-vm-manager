package com.kamalkavin96.backend.jobengine.services;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.entity.*;
import com.kamalkavin96.backend.jobengine.enums.*;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.recovery.JobRecoveryStrategyResolver;
import com.kamalkavin96.backend.jobengine.registry.JobHandlerRegistry;
import com.kamalkavin96.backend.jobengine.repository.*;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.PageRequest;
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
public class JobRecoveryTransactionService {

        private final JobRepository jobRepository;

        private final JobStepRepository jobStepRepository;

        private final JobAttemptRepository jobAttemptRepository;

        private final JobResourceLockRepository resourceLockRepository;

        private final JobRecoveryStrategyResolver strategyResolver;

        private final JobHandlerRegistry handlerRegistry;

        private final JobOutboxService outboxService;

        private final JobLogService jobLogService;

        private final JobEngineProperties properties;

        private final JobRuntimeConfiguration runtimeConfiguration;

        private final JobManagementTransactionService jobManagementTransactionService;

        private final JobSseEventPublisher sseEventPublisher;

        private final JobLifecycleService jobLifecycleService;

        // =====================================================
        // FIND RECOVERABLE JOBS
        // =====================================================

        @Transactional(readOnly = true)
        public List<String> findRecoverableJobs() {

                return jobRepository.findRecoverableJobIds(

                                JobStatus.RUNNING,

                                Instant.now(),

                                PageRequest.of(
                                                0,
                                                properties.getRecovery().getBatchSize()));
        }

        // =====================================================
        // RECOVER EXPIRED JOB
        // =====================================================

        @Transactional
        public boolean recoverExpiredJob(String jobId) {

                JobEntity job = jobRepository

                                .findByJobIdForUpdate(jobId)

                                .orElse(null);

                Instant now = Instant.now();

                if (job == null

                                || job.getStatus() != JobStatus.RUNNING

                                || (job.getLeaseUntil() != null
                                                && job.getLeaseUntil().isAfter(now))) {

                        return false;
                }

                return recover(

                                job,

                                now,

                                JobAttemptStatus.INTERRUPTED,

                                "Execution lease expired");
        }

        // =====================================================
        // RECOVER TIMED OUT EXECUTION
        // =====================================================

        @Transactional
        public boolean recoverTimedOutExecution(
                        JobExecutionClaim claim) {

                if (claim == null) {

                        return false;
                }

                JobEntity job = jobRepository

                                .findByJobIdForUpdate(claim.jobId())

                                .orElse(null);

                Instant now = Instant.now();

                if (!matchesClaim(job, claim)

                                || claim.deadline() == null

                                || now.isBefore(claim.deadline())) {

                        return false;
                }

                return recover(

                                job,

                                now,

                                JobAttemptStatus.TIMED_OUT,

                                "Job step execution timed out");
        }

        // =====================================================
        // RECOVERY TRANSACTION
        // =====================================================

        private boolean recover(
                        JobEntity job,
                        Instant now,
                        JobAttemptStatus attemptStatus,
                        String reason) {

                String previousProcessorId = job.getProcessorId();

                Long previousFencingToken = job.getFencingToken();

                // =================================================
                // FIND CURRENT EXECUTION STEP
                // =================================================

                JobStepEntity step = job.getCurrentStep() == null

                                ? null

                                : jobStepRepository.findStepForUpdate(

                                                job.getJobId(),

                                                job.getCurrentStep())

                                                .orElse(null);

                // =================================================
                // REVOKE EXECUTION OWNERSHIP
                // =================================================

                boolean lockValid = revokeOwnership(job, now);

                // =================================================
                // FIND RUNNING EXECUTION ATTEMPTS
                // =================================================

                List<JobAttemptEntity> attempts = jobAttemptRepository.findByJobIdAndStatus(

                                job.getJobId(),

                                JobAttemptStatus.RUNNING);

                // =================================================
                // CLOSE INTERRUPTED ATTEMPTS
                // =================================================

                for (JobAttemptEntity attempt : attempts) {

                        closeAttempt(

                                        attempt,

                                        now,

                                        attemptStatus,

                                        attemptStatus == JobAttemptStatus.TIMED_OUT

                                                        ? "STEP_TIMEOUT"

                                                        : "EXECUTION_INTERRUPTED",

                                        reason);

                        publishAttemptUpdated(
                                        job,
                                        attempt);
                }

                // =================================================
                // VALIDATE CURRENT STEP
                // =================================================

                if (step == null
                                || step.getStatus() != JobStepStatus.RUNNING) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "INVALID_STEP_STATE",

                                        "Running job has no valid running step",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE RESOURCE LOCK
                // =================================================

                if (!lockValid) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "RESOURCE_LOCK_LOST",

                                        "Required resource lock is missing",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE JOB DEFINITION
                // =================================================

                var definition = handlerRegistry.findDefinition(

                                job.getJobType(),

                                job.getJobVersion())

                                .orElse(null);

                if (definition == null

                                || !definition.enabled()

                                || !definition.isSupportedExecutionType()) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "JOB_HANDLER_UNAVAILABLE",

                                        "Job definition unavailable",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE STEP DEFINITION
                // =================================================

                boolean stepDefinitionExists = definition.steps()

                                .stream()

                                .anyMatch(item -> Objects.equals(

                                                item.stepName(),

                                                step.getStepName()));

                if (!stepDefinitionExists) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "STEP_HANDLER_UNAVAILABLE",

                                        "Step definition unavailable",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE RUNTIME CONFIGURATION
                // =================================================

                /*
                 * Ownership must be revoked even when
                 * automatic recovery is disabled.
                 */

                if (!runtimeConfiguration.isRecoveryEnabled()

                                || !runtimeConfiguration.isRetryEnabled()) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "AUTOMATIC_RECOVERY_DISABLED",

                                        "Automatic recovery or retry is disabled",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE WAITING DEADLINE
                // =================================================

                if (isWaitingExpired(step, now)) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "WAITING_TIMEOUT",

                                        "Maximum waiting duration exceeded",

                                        now);

                        return true;
                }

                // =================================================
                // RESOLVE RECOVERY STRATEGY
                // =================================================

                var decision = strategyResolver.resolve(
                                step,
                                reason);

                if (decision == null) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "INVALID_RECOVERY_DECISION",

                                        "Recovery strategy returned no decision",

                                        now);

                        return true;
                }

                // =================================================
                // CHECK AUTOMATIC RECOVERY ELIGIBILITY
                // =================================================

                if (!decision.automaticallyRecoverable()

                                || decision.nextExecutionAt() == null) {

                        markManualRecovery(

                                        job,

                                        step,

                                        decision.errorCode(),

                                        decision.reason(),

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE RECOVERY STRATEGY CONSISTENCY
                // =================================================

                JobRecoveryStrategy strategy = step.getRecoveryStrategy();

                boolean validStrategy =

                                (strategy == JobRecoveryStrategy.RETRY_SAFE

                                                && !decision.reconciliationRequired())

                                                || (strategy == JobRecoveryStrategy.RECONCILE

                                                                && decision.reconciliationRequired());

                if (!validStrategy) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "INVALID_RECOVERY_STRATEGY",

                                        "Recovery decision does not match step recovery strategy",

                                        now);

                        return true;
                }

                // =================================================
                // VALIDATE JOB RETRY BUDGET
                // =================================================

                int currentRetries = Objects.requireNonNullElse(

                                job.getRetryCount(),

                                0);

                Integer maxRetries = job.getMaxRetries();

                if (maxRetries != null
                                && currentRetries >= maxRetries) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "RETRY_EXHAUSTED",

                                        "Maximum job retry attempts exceeded",

                                        now);

                        return true;
                }

                // =================================================
                // NORMALIZE NEXT EXECUTION
                // =================================================

                Instant nextExecution = normalizeNextExecution(

                                decision.nextExecutionAt(),

                                now);

                // =================================================
                // VALIDATE RECOVERY EXECUTION DEADLINE
                // =================================================

                if (isWaitingExpired(step, nextExecution)) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "WAITING_TIMEOUT",

                                        "Recovery exceeds waiting deadline",

                                        now);

                        return true;
                }

                // =================================================
                // UPDATE RECOVERY COUNTERS
                // =================================================

                int recoveryCount = Objects.requireNonNullElse(

                                step.getRecoveryCount(),

                                0) + 1;

                step.setRecoveryCount(recoveryCount);

                step.setLastRecoveryAt(now);

                step.setRecoveryReason(truncate(reason));

                step.setRecoveryPending(
                                decision.reconciliationRequired());

                job.setRetryCount(currentRetries + 1);

                // =================================================
                // UPDATE STEP EXECUTION DURATION
                // =================================================

                if (step.getStartedAt() != null) {

                        step.setDurationMs(

                                        Math.max(

                                                        0L,

                                                        Duration.between(

                                                                        step.getStartedAt(),

                                                                        now).toMillis()));
                }

                // =================================================
                // SCHEDULE RECOVERY
                // =================================================

                schedule(

                                job,

                                step,

                                nextExecution,

                                decision.errorCode(),

                                decision.reason(),

                                JobEventType.JOB_RECOVERY_READY,

                                now);

                // =================================================
                // WRITE RECOVERY LOG
                // =================================================

                jobLogService.log(

                                job.getJobId(),

                                step.getStepName(),

                                previousProcessorId,

                                step.getAttemptCount(),

                                JobLogLevel.WARN,

                                "Job recovery processed",

                                Map.of(

                                                "recoveryCount",
                                                recoveryCount,

                                                "previousFencingToken",
                                                Objects.requireNonNullElse(
                                                                previousFencingToken,
                                                                0L),

                                                "fencingToken",
                                                job.getFencingToken(),

                                                "reconciliationRequired",
                                                decision.reconciliationRequired(),

                                                "status",
                                                job.getStatus().name()));

                // =================================================
                // PUBLISH AUTOMATIC RECOVERY EVENT
                // =================================================

                if (job.getStatus() == JobStatus.RETRY_SCHEDULED) {

                        publishJobRecovered(job);
                }

                return true;
        }

        // =====================================================
        // REQUEUE UNSTARTED EXECUTION
        // =====================================================

        @Transactional
        public boolean requeueUnstartedExecution(
                        JobExecutionClaim claim) {

                if (claim == null) {

                        return false;
                }

                // =================================================
                // ACQUIRE JOB LOCK
                // =================================================

                JobEntity job = jobRepository

                                .findByJobIdForUpdate(claim.jobId())

                                .orElse(null);

                // =================================================
                // VALIDATE EXECUTION CLAIM
                // =================================================

                if (!matchesClaim(job, claim)) {

                        return false;
                }

                // =================================================
                // ACQUIRE STEP LOCK
                // =================================================

                JobStepEntity step = jobStepRepository

                                .findStepForUpdate(

                                                claim.jobId(),

                                                claim.stepName())

                                .orElse(null);

                // =================================================
                // VALIDATE STEP OWNERSHIP
                // =================================================

                if (step == null

                                || step.getStatus() != JobStepStatus.RUNNING

                                || !Objects.equals(

                                                step.getAttemptCount(),

                                                claim.attemptNumber())) {

                        return false;
                }

                // =================================================
                // FIND CURRENT ATTEMPT
                // =================================================

                JobAttemptEntity attempt = jobAttemptRepository

                                .findByJobIdAndStepNameAndAttemptNumber(

                                                claim.jobId(),

                                                claim.stepName(),

                                                claim.attemptNumber())

                                .orElse(null);

                // =================================================
                // VALIDATE ATTEMPT OWNERSHIP
                // =================================================

                if (attempt == null

                                || attempt.getStatus() != JobAttemptStatus.RUNNING

                                || !Objects.equals(

                                                attempt.getFencingToken(),

                                                claim.fencingToken())

                                || !Objects.equals(

                                                attempt.getProcessorId(),

                                                claim.processorId())) {

                        return false;
                }

                Instant now = Instant.now();

                // =================================================
                // CLOSE UNSTARTED ATTEMPT
                // =================================================

                closeAttempt(

                                attempt,

                                now,

                                JobAttemptStatus.INTERRUPTED,

                                "EXECUTION_NOT_STARTED",

                                "Execution rejected before handler invocation");

                publishAttemptUpdated(
                                job,
                                attempt);

                // =================================================
                // REVOKE EXECUTION OWNERSHIP
                // =================================================

                if (!revokeOwnership(job, now)) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "RESOURCE_LOCK_LOST",

                                        "Required resource lock is missing",

                                        now);

                        return true;
                }

                // =================================================
                // CALCULATE NEXT EXECUTION
                // =================================================

                Instant nextExecution = now.plusSeconds(1);

                // =================================================
                // VALIDATE WAITING DEADLINE
                // =================================================

                if (isWaitingExpired(step, nextExecution)) {

                        markManualRecovery(

                                        job,

                                        step,

                                        "WAITING_TIMEOUT",

                                        "Waiting deadline exceeded before execution",

                                        now);

                        return true;
                }

                // =================================================
                // PRESERVE RECOVERY MODE
                // =================================================

                step.setRecoveryPending(
                                claim.recovering());

                /*
                 * No retry-budget consumption because
                 * the job handler was not invoked.
                 */

                // =================================================
                // REQUEUE EXECUTION
                // =================================================

                schedule(

                                job,

                                step,

                                nextExecution,

                                "EXECUTION_NOT_STARTED",

                                "Execution will be dispatched again",

                                claim.recovering()

                                                ? JobEventType.JOB_RECOVERY_READY

                                                : JobEventType.JOB_RETRY_READY,

                                now);

                jobLogService.warn(

                                job.getJobId(),

                                "Unstarted execution safely requeued");

                return true;
        }

        // =====================================================
        // SCHEDULE RECOVERY
        // =====================================================

        private void schedule(
                        JobEntity job,
                        JobStepEntity step,
                        Instant nextExecution,
                        String errorCode,
                        String reason,
                        JobEventType event,
                        Instant now) {

                String normalizedErrorCode = normalizeErrorCode(errorCode);

                // =================================================
                // UPDATE STEP STATUS
                // =================================================

                step.setStatus(
                                JobStepStatus.RETRY_SCHEDULED);

                step.setNextRetryAt(nextExecution);

                step.setCompletedAt(null);

                step.setErrorCode(normalizedErrorCode);

                step.setErrorMessage(truncate(reason));

                // =================================================
                // UPDATE JOB STATUS
                // =================================================

                job.setStatus(
                                JobStatus.RETRY_SCHEDULED);

                job.setNextExecutionAt(nextExecution);

                job.setCompletedAt(null);

                job.setErrorCode(normalizedErrorCode);

                job.setErrorMessage(truncate(reason));

                // =================================================
                // APPLY PENDING CONTROL ACTION
                // =================================================

                applyRecoveredRequestedAction(
                                job,
                                now);

                // =================================================
                // ENQUEUE NEXT EXECUTION
                // =================================================

                if (job.getStatus().isExecutable()) {

                        outboxService.enqueue(

                                        job,

                                        event,

                                        nextExecution);
                }

                // =================================================
                // PUBLISH SSE EVENTS
                // =================================================

                publishRecoveryEvents(
                                job,
                                step);
        }

        // =====================================================
        // REVOKE EXECUTION OWNERSHIP
        // =====================================================

        private boolean revokeOwnership(
                        JobEntity job,
                        Instant now) {

                // =================================================
                // INCREMENT FENCING TOKEN
                // =================================================

                long fencingToken = Objects.requireNonNullElse(

                                job.getFencingToken(),

                                0L) + 1L;

                job.setFencingToken(fencingToken);

                // =================================================
                // CLEAR PROCESSOR OWNERSHIP
                // =================================================

                job.setProcessorId(null);

                job.setLeaseUntil(null);

                job.setLastHeartbeatAt(now);

                // =================================================
                // VALIDATE RESOURCE LOCK REQUIREMENT
                // =================================================

                String lockKey = job.getResourceLockKey();

                if (lockKey == null || lockKey.isBlank()) {

                        return handlerRegistry.findDefinition(

                                        job.getJobType(),

                                        job.getJobVersion())

                                        .map(definition -> !definition.resourceLockRequired())

                                        .orElse(false);
                }

                // =================================================
                // ACQUIRE RESOURCE LOCK
                // =================================================

                var lock = resourceLockRepository

                                .findByLockKeyForUpdate(lockKey)

                                .orElse(null);

                // =================================================
                // VALIDATE LOGICAL JOB OWNERSHIP
                // =================================================

                if (lock == null

                                || !Objects.equals(

                                                lock.getOwnerJobId(),

                                                job.getJobId())) {

                        return false;
                }

                // =================================================
                // REVOKE OLD PROCESSOR OWNERSHIP
                // =================================================

                lock.setProcessorId(null);

                lock.setFencingToken(fencingToken);

                /*
                 * Preserve ownerJobId.
                 *
                 * Recovery must not release logical ownership
                 * of the resource.
                 */

                return true;
        }

        // =====================================================
        // CLOSE EXECUTION ATTEMPT
        // =====================================================

        private void closeAttempt(
                        JobAttemptEntity attempt,
                        Instant now,
                        JobAttemptStatus status,
                        String errorCode,
                        String reason) {

                attempt.setStatus(status);

                attempt.setCompletedAt(now);

                attempt.setErrorCode(
                                normalizeErrorCode(errorCode));

                attempt.setErrorMessage(
                                truncate(reason));

                // =================================================
                // CALCULATE EXECUTION DURATION
                // =================================================

                if (attempt.getStartedAt() != null) {

                        attempt.setDurationMs(

                                        Math.max(

                                                        0L,

                                                        Duration.between(

                                                                        attempt.getStartedAt(),

                                                                        now).toMillis()));
                }
        }

        // =====================================================
        // VALIDATE EXECUTION CLAIM
        // =====================================================

        private boolean matchesClaim(
                        JobEntity job,
                        JobExecutionClaim claim) {

                return job != null

                                && claim != null

                                && job.getStatus() == JobStatus.RUNNING

                                && Objects.equals(

                                                job.getJobId(),

                                                claim.jobId())

                                && Objects.equals(

                                                job.getProcessorId(),

                                                claim.processorId())

                                && Objects.equals(

                                                job.getFencingToken(),

                                                claim.fencingToken())

                                && Objects.equals(

                                                job.getCurrentStep(),

                                                claim.stepName());
        }

        // =====================================================
        // VALIDATE WAITING DEADLINE
        // =====================================================

        private boolean isWaitingExpired(
                        JobStepEntity step,
                        Instant now) {

                if (step.getWaitingSince() == null) {

                        return false;
                }

                long maxWaitingSeconds = Math.max(

                                1L,

                                Objects.requireNonNullElse(

                                                step.getMaxWaitingSeconds(),

                                                0L));

                Instant waitingDeadline = step.getWaitingSince()

                                .plusSeconds(maxWaitingSeconds);

                return !now.isBefore(waitingDeadline);
        }

        // =====================================================
        // MARK MANUAL RECOVERY REQUIRED
        // =====================================================

        private void markManualRecovery(
                        JobEntity job,
                        JobStepEntity step,
                        String errorCode,
                        String reason,
                        Instant now) {

                String normalizedErrorCode = normalizeErrorCode(errorCode);

                // =================================================
                // CAPTURE PREVIOUS JOB STATUS
                // =================================================

                JobStatus previousStatus = job.getStatus();

                // =================================================
                // UPDATE JOB STATUS
                // =================================================

                job.setStatus(
                                JobStatus.RECOVERY_REQUIRED);

                job.setProcessorId(null);

                job.setLeaseUntil(null);

                job.setNextExecutionAt(null);

                job.setLastHeartbeatAt(now);

                job.setErrorCode(normalizedErrorCode);

                job.setErrorMessage(truncate(reason));

                // =================================================
                // UPDATE STEP STATUS
                // =================================================

                if (step != null
                                && !step.getStatus().isSuccessful()) {

                        step.setStatus(
                                        JobStepStatus.RECOVERY_REQUIRED);

                        step.setRecoveryPending(true);

                        step.setNextRetryAt(null);

                        step.setCompletedAt(now);

                        step.setErrorCode(normalizedErrorCode);

                        step.setErrorMessage(truncate(reason));

                        step.setLastRecoveryAt(now);

                        step.setRecoveryReason(truncate(reason));

                        // =============================================
                        // UPDATE STEP DURATION
                        // =============================================

                        if (step.getStartedAt() != null) {

                                step.setDurationMs(

                                                Math.max(

                                                                0L,

                                                                Duration.between(

                                                                                step.getStartedAt(),

                                                                                now).toMillis()));
                        }
                }

                // =================================================
                // CLEAR PENDING CONTROL ACTION
                // =================================================

                jobManagementTransactionService
                                .clearRequestedAction(job);

                // =================================================
                // INVOKE PROVIDER LIFECYCLE CALLBACK
                // =================================================

                /*
                 * This callback executes within the same transaction.
                 *
                 * Example:
                 *
                 * InstaBox recreation job:
                 *
                 * - recreationStatus = RECOVERY_REQUIRED
                 * - activeJobId remains unchanged
                 * - replacementMachineId remains unchanged
                 * - synchronization protection remains active
                 *
                 * No provider HTTP or SSH operations should be
                 * performed by the lifecycle callback.
                 */

                jobLifecycleService.onStatusChanged(

                                job,

                                previousStatus);

                // =================================================
                // PRESERVE RESOURCE LOCK
                // =================================================

                /*
                 * Do not release the resource lock.
                 *
                 * The resource remains protected until the
                 * recovery operation is completed.
                 */

                // =================================================
                // WRITE JOB LOG
                // =================================================

                jobLogService.error(

                                job.getJobId(),

                                "Manual recovery required: " + reason);

                // =================================================
                // WRITE APPLICATION LOG
                // =================================================

                log.warn(

                                "Manual recovery required: jobId={}, errorCode={}, reason={}",

                                job.getJobId(),

                                normalizedErrorCode,

                                reason);

                // =================================================
                // PUBLISH SSE EVENTS
                // =================================================

                publishRecoveryEvents(

                                job,

                                step);
        }

        // =====================================================
        // APPLY RECOVERED LIFECYCLE ACTIONS
        // =====================================================

        private void applyRecoveredRequestedAction(
                        JobEntity job,
                        Instant now) {

                JobControlAction action = job.getRequestedAction();

                if (action == null) {

                        return;
                }

                // =================================================
                // CLEAR ACTION FOR TERMINAL OR RECOVERY STATE
                // =================================================

                if (job.getStatus().isTerminal()

                                || job.getStatus() == JobStatus.RECOVERY_REQUIRED) {

                        jobManagementTransactionService
                                        .clearRequestedAction(job);

                        return;
                }

                // =================================================
                // VALIDATE EXECUTABLE STATE
                // =================================================

                if (!job.getStatus().isExecutable()) {

                        return;
                }

                // =================================================
                // HANDLE PAUSE OR CANCEL REQUEST
                // =================================================

                if (action == JobControlAction.PAUSE

                                || action == JobControlAction.CANCEL) {

                        /*
                         * Interrupted execution may have already
                         * performed provider-side mutations.
                         *
                         * Therefore, a pending cancellation request
                         * is converted into a safe pause.
                         *
                         * pauseAtBoundary() invokes the lifecycle
                         * callback through the management service.
                         */

                        jobManagementTransactionService
                                        .pauseAtBoundary(

                                                        job,

                                                        now);

                        jobLogService.warn(

                                        job.getJobId(),

                                        "Job paused following recovery: " + action);

                } else {

                        jobManagementTransactionService
                                        .clearRequestedAction(job);
                }
        }

        // =====================================================
        // SSE RECOVERY EVENTS
        // =====================================================

        private void publishRecoveryEvents(
                        JobEntity job,
                        JobStepEntity step) {

                try {

                        // =============================================
                        // PUBLISH STEP UPDATE
                        // =============================================

                        if (step != null) {

                                sseEventPublisher.publishStep(

                                                JobSseEventType.JOB_STEP_UPDATED,

                                                job,

                                                step);
                        }

                        // =============================================
                        // PUBLISH JOB STATUS
                        // =============================================

                        sseEventPublisher.publishJobState(job);

                        // =============================================
                        // PUBLISH QUEUE UPDATE
                        // =============================================

                        sseEventPublisher.publishQueueUpdated(job);

                } catch (RuntimeException exception) {

                        log.warn(

                                        "Unable to publish recovery SSE events: jobId={}",

                                        job.getJobId(),

                                        exception);
                }
        }

        // =====================================================
        // SSE AUTOMATIC RECOVERY SCHEDULED
        // =====================================================

        private void publishJobRecovered(
                        JobEntity job) {

                try {

                        sseEventPublisher.publishJob(

                                        JobSseEventType.JOB_RECOVERED,

                                        job);

                } catch (RuntimeException exception) {

                        log.warn(

                                        "Unable to publish recovered job SSE event: jobId={}",

                                        job.getJobId(),

                                        exception);
                }
        }

        // =====================================================
        // SSE ATTEMPT UPDATED
        // =====================================================

        private void publishAttemptUpdated(
                        JobEntity job,
                        JobAttemptEntity attempt) {

                try {

                        sseEventPublisher.publish(

                                        JobSseEventType.JOB_ATTEMPT_UPDATED,

                                        job.getJobId(),

                                        job.getProvider(),

                                        attempt.getStepName(),

                                        attempt.getProcessorId(),

                                        Map.of(

                                                        "attemptNumber",
                                                        Objects.requireNonNullElse(

                                                                        attempt.getAttemptNumber(),

                                                                        0),

                                                        "status",
                                                        attempt.getStatus().name(),

                                                        "durationMs",
                                                        Objects.requireNonNullElse(

                                                                        attempt.getDurationMs(),

                                                                        0L),

                                                        "fencingToken",
                                                        Objects.requireNonNullElse(

                                                                        attempt.getFencingToken(),

                                                                        0L),

                                                        "refreshRequired",
                                                        true));

                } catch (RuntimeException exception) {

                        log.warn(

                                        "Unable to publish recovery attempt SSE event: jobId={}",

                                        job.getJobId(),

                                        exception);
                }
        }

        // =====================================================
        // NORMALIZE NEXT EXECUTION TIME
        // =====================================================

        private Instant normalizeNextExecution(
                        Instant requested,
                        Instant now) {

                Instant minimum = now.plusSeconds(1);

                return requested == null

                                || requested.isBefore(minimum)

                                                ? minimum

                                                : requested;
        }

        // =====================================================
        // NORMALIZE ERROR CODE
        // =====================================================

        private String normalizeErrorCode(
                        String value) {

                if (value == null || value.isBlank()) {

                        return "RECOVERY_REQUIRED";
                }

                return value.length() > 100

                                ? value.substring(0, 100)

                                : value;
        }

        // =====================================================
        // TRUNCATE ERROR MESSAGE
        // =====================================================

        private String truncate(
                        String value) {

                if (value == null) {

                        return null;
                }

                return value.length() > 4000

                                ? value.substring(0, 4000)

                                : value;
        }
}