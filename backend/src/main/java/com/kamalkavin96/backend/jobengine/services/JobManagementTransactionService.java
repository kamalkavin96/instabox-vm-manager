package com.kamalkavin96.backend.jobengine.services;

import com.kamalkavin96.backend.jobengine.dto.response.JobActionResponse;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.*;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.exception.JobNotFoundException;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;
import com.kamalkavin96.backend.jobengine.repository.JobStepRepository;
import com.kamalkavin96.backend.jobengine.repository.JobResourceLockRepository;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleService;
import com.kamalkavin96.backend.jobengine.validation.JobStateTransitionValidator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobManagementTransactionService {

    private final JobRepository jobRepository;
    private final JobStepRepository jobStepRepository;
    private final JobResourceLockRepository jobResourceLockRepository;

    private final JobResourceLockService jobResourceLockService;
    private final JobOutboxService jobOutboxService;
    private final JobLogService jobLogService;
    private final JobStateTransitionValidator validator;
    private final JobSseEventPublisher sseEventPublisher;
    private final JobLifecycleService jobLifecycleService;

    // =====================================================
    // PAUSE
    // =====================================================

    @Transactional
    public JobActionResponse pause(String jobId) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validatePause(job);

        if (job.getStatus() == JobStatus.PAUSED) {

            return response(
                    job,
                    JobControlAction.PAUSE,
                    previousStatus,
                    false,
                    "Job is already paused");
        }

        if (job.getStatus() == JobStatus.RUNNING) {

            if (job.getRequestedAction() != JobControlAction.PAUSE) {

                job.setRequestedAction(JobControlAction.PAUSE);
                job.setActionRequestedAt(Instant.now());

                jobLogService.info(
                        jobId,
                        "Pause requested. Waiting for execution boundary");

                publishJobEvents(job);
            }

            return response(
                    job,
                    JobControlAction.PAUSE,
                    previousStatus,
                    true,
                    "Job will pause after the current execution finishes");
        }

        pauseAtBoundary(job, Instant.now());

        jobLogService.info(
                jobId,
                "Job paused successfully");

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.PAUSE,
                previousStatus,
                false,
                "Job paused successfully");
    }

    // =====================================================
    // RESUME
    // =====================================================

    @Transactional
    public JobActionResponse resume(String jobId) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validateResume(job);

        validateResourceLockOwnership(job);

        Instant now = Instant.now();

        JobStatus restoredStatus = job.getPausedFromStatus();

        if (restoredStatus == null
                || !restoredStatus.isExecutable()) {

            throw new JobEngineException(
                    "INVALID_PAUSED_STATE",
                    "Original executable state is unavailable");
        }

        Instant nextExecutionAt = job.getNextExecutionAt();

        if (nextExecutionAt == null
                || nextExecutionAt.isBefore(now)) {

            nextExecutionAt = now;
        }

        job.setStatus(restoredStatus);
        job.setNextExecutionAt(nextExecutionAt);
        job.setPausedFromStatus(null);
        job.setPausedAt(null);

        clearRequestedAction(job);

        // Invoke provider-specific lifecycle callback.

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        jobOutboxService.enqueue(
                job,
                JobEventType.JOB_RESUMED,
                nextExecutionAt);

        jobLogService.info(
                jobId,
                "Job resumed successfully");

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.RESUME,
                previousStatus,
                false,
                "Job resumed successfully");
    }

    // =====================================================
    // CANCEL
    // =====================================================

    @Transactional
    public JobActionResponse cancel(String jobId) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validateCancel(job);

        if (job.getStatus() == JobStatus.CANCELLED) {

            return response(
                    job,
                    JobControlAction.CANCEL,
                    previousStatus,
                    false,
                    "Job is already cancelled");
        }

        if (job.getStatus() == JobStatus.RUNNING) {

            if (job.getRequestedAction()
                    != JobControlAction.CANCEL) {

                job.setRequestedAction(JobControlAction.CANCEL);
                job.setActionRequestedAt(Instant.now());

                jobLogService.warn(
                        jobId,
                        "Cancellation requested. "
                                + "Waiting for execution boundary");

                publishJobEvents(job);
            }

            return response(
                    job,
                    JobControlAction.CANCEL,
                    previousStatus,
                    true,
                    "Cancellation requested");
        }

        List<JobStepEntity> steps = loadSteps(jobId);

        if (!canCancelSafely(steps)) {

            throw new JobEngineException(
                    "UNSAFE_JOB_CANCELLATION",
                    "Job has execution history. "
                            + "Provider-specific cancellation "
                            + "or recovery is required");
        }

        cancelAtBoundary(
                job,
                steps,
                Instant.now());

        publishStepEvents(job, steps);

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.CANCEL,
                previousStatus,
                false,
                "Job cancelled successfully");
    }

    // =====================================================
    // RETRY FAILED JOB
    // =====================================================

    @Transactional
    public JobActionResponse retry(String jobId) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validateRetry(job);

        JobStepEntity step = findFirstIncompleteStep(jobId);

        // =================================================
        // VALIDATE FAILED STEP
        // =================================================

        if (step.getStatus() != JobStepStatus.FAILED) {

            throw new JobEngineException(
                    "JOB_STEP_NOT_RETRYABLE",
                    "The current step is not in FAILED status");
        }

        // =================================================
        // VALIDATE RECOVERY STRATEGY
        // =================================================

        if (step.getRecoveryStrategy()
                != JobRecoveryStrategy.RETRY_SAFE) {

            throw new JobEngineException(
                    "JOB_STEP_NOT_RETRYABLE",
                    "The failed step is not marked RETRY_SAFE");
        }

        // =================================================
        // VALIDATE RECOVERY STATE
        // =================================================

        if (Boolean.TRUE.equals(step.getRecoveryPending())) {

            throw new JobEngineException(
                    "JOB_RECOVERY_REQUIRED",
                    "The step requires reconciliation before retry");
        }

        // =================================================
        // REACQUIRE RESOURCE LOCK
        // =================================================

        // Reacquire resource lock released during failure.

        String lockKey = job.getResourceLockKey();

        if (lockKey != null && !lockKey.isBlank()) {

            jobResourceLockService.acquire(
                    lockKey,
                    job.getJobId(),
                    job.getProvider(),
                    job.getResourceId());
        }

        Instant now = Instant.now();

        // =================================================
        // RESET STEP RETRY STATE
        // =================================================

        // Preserve execution attempt history.

        step.setRetryCount(0);
        step.setPollCount(0);
        step.setWaitingSince(null);
        step.setRecoveryPending(false);

        prepareStepForRetry(step, now);

        // =================================================
        // RESET JOB RETRY STATE
        // =================================================

        job.setRetryCount(0);

        prepareJobForRetry(job, step, now);

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // =================================================
        // SCHEDULE RETRY
        // =================================================

        jobOutboxService.enqueue(
                job,
                JobEventType.JOB_RETRY_READY,
                now);

        jobLogService.info(
                jobId,
                "Manual retry requested");

        // =================================================
        // PUBLISH SSE EVENTS
        // =================================================

        publishStepEvent(job, step);

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.RETRY,
                previousStatus,
                false,
                "Job scheduled for retry");
    }

    // =====================================================
    // CONTROLLED RECOVERY
    // =====================================================

    @Transactional
    public JobActionResponse recover(String jobId) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validateRecover(job);

        // =================================================
        // VALIDATE RESOURCE LOCK OWNERSHIP
        // =================================================

        validateResourceLockOwnership(job);

        JobStepEntity step = findFirstIncompleteStep(jobId);

        // =================================================
        // VALIDATE RECOVERY STATE
        // =================================================

        if (step.getStatus()
                != JobStepStatus.RECOVERY_REQUIRED) {

            throw new JobEngineException(
                    "INVALID_RECOVERY_STATE",
                    "Current step is not awaiting recovery");
        }

        // =================================================
        // VALIDATE RECOVERY STRATEGY
        // =================================================

        JobRecoveryStrategy strategy =
                step.getRecoveryStrategy();

        if (strategy == null
                || strategy == JobRecoveryStrategy.MANUAL) {

            throw new JobEngineException(
                    "MANUAL_RECOVERY_REQUIRED",
                    "This step requires provider-specific "
                            + "manual intervention");
        }

        Instant now = Instant.now();

        // =================================================
        // RESET STEP EXECUTION STATE
        // =================================================

        step.setRetryCount(0);
        step.setPollCount(0);
        step.setWaitingSince(null);

        step.setRecoveryPending(
                strategy == JobRecoveryStrategy.RECONCILE);

        prepareStepForRetry(step, now);

        // =================================================
        // RESET JOB EXECUTION STATE
        // =================================================

        job.setRetryCount(0);

        prepareJobForRetry(job, step, now);

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // =================================================
        // SCHEDULE RECOVERY
        // =================================================

        jobOutboxService.enqueue(
                job,
                JobEventType.JOB_RECOVERY_READY,
                now);

        jobLogService.warn(
                jobId,
                "Controlled recovery requested using strategy "
                        + strategy);

        // =================================================
        // PUBLISH SSE EVENTS
        // =================================================

        publishStepEvent(job, step);

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.RECOVER,
                previousStatus,
                false,
                "Job scheduled for recovery");
    }

    // =====================================================
    // UPDATE PRIORITY
    // =====================================================

    @Transactional
    public JobActionResponse updatePriority(
            String jobId,
            JobPriority priority) {

        JobEntity job = findJobForUpdate(jobId);

        JobStatus previousStatus = job.getStatus();

        validator.validatePriorityUpdate(job);

        if (priority == null) {

            throw new JobEngineException(
                    "INVALID_JOB_PRIORITY",
                    "Priority is required");
        }

        JobPriority oldPriority = job.getPriority();

        job.setPriority(priority);
        job.setPriorityWeight(priority.getWeight());

        jobLogService.info(
                jobId,
                "Priority changed from "
                        + oldPriority
                        + " to "
                        + priority);

        publishJobEvents(job);

        return response(
                job,
                JobControlAction.UPDATE_PRIORITY,
                previousStatus,
                false,
                "Job priority updated successfully");
    }

    // =====================================================
    // PAUSE AT EXECUTION BOUNDARY
    // =====================================================

    public void pauseAtBoundary(
            JobEntity job,
            Instant now) {

        // =================================================
        // VALIDATE EXECUTABLE STATE
        // =================================================

        if (!job.getStatus().isExecutable()) {

            throw new JobEngineException(
                    "INVALID_PAUSED_STATE",
                    "Job is not at an executable boundary");
        }

        // =================================================
        // CAPTURE PREVIOUS STATUS
        // =================================================

        JobStatus previousStatus = job.getStatus();

        job.setPausedFromStatus(previousStatus);

        // =================================================
        // UPDATE JOB STATUS
        // =================================================

        job.setStatus(JobStatus.PAUSED);
        job.setPausedAt(now);

        // =================================================
        // CLEAR EXECUTION OWNERSHIP
        // =================================================

        job.setProcessorId(null);
        job.setLeaseUntil(null);

        clearRequestedAction(job);

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // Preserve nextExecutionAt and resource lock.
        //
        // SSE events are published by the calling transaction
        // service after all state changes are completed.
    }

    // =====================================================
    // CANCEL AT EXECUTION BOUNDARY
    // =====================================================

    public void cancelAtBoundary(
            JobEntity job,
            List<JobStepEntity> steps,
            Instant now) {

        // =================================================
        // VALIDATE SAFE CANCELLATION
        // =================================================

        if (!canCancelSafely(steps)) {

            throw new JobEngineException(
                    "UNSAFE_JOB_CANCELLATION",
                    "Cannot safely cancel a job with execution history");
        }

        // =================================================
        // CANCEL INCOMPLETE STEPS
        // =================================================

        for (JobStepEntity step : steps) {

            if (!step.getStatus().isSuccessful()) {

                step.setStatus(JobStepStatus.CANCELLED);
                step.setNextRetryAt(null);
                step.setCompletedAt(now);
                step.setRecoveryPending(false);
            }
        }

        // =================================================
        // CAPTURE PREVIOUS JOB STATUS
        // =================================================

        JobStatus previousStatus = job.getStatus();

        // =================================================
        // UPDATE JOB STATUS
        // =================================================

        job.setStatus(JobStatus.CANCELLED);

        job.setCancelledAt(now);
        job.setCompletedAt(now);
        job.setNextExecutionAt(null);

        // =================================================
        // CLEAR EXECUTION OWNERSHIP
        // =================================================

        job.setProcessorId(null);
        job.setLeaseUntil(null);

        job.setPausedAt(null);
        job.setPausedFromStatus(null);

        clearRequestedAction(job);

        // =================================================
        // INVOKE LIFECYCLE CALLBACK
        // =================================================

        jobLifecycleService.onStatusChanged(
                job,
                previousStatus);

        // =================================================
        // RELEASE RESOURCE LOCK
        // =================================================

        jobResourceLockService.releaseByJobId(
                job.getJobId());

        jobLogService.warn(
                job.getJobId(),
                "Job cancelled successfully");
    }

    // =====================================================
    // SAFE CANCELLATION VALIDATION
    // =====================================================

    public boolean canCancelSafely(
            List<JobStepEntity> steps) {

        return steps != null

                && !steps.isEmpty()

                && steps.stream().allMatch(step ->

                        step.getStatus() == JobStepStatus.PENDING

                        && Objects.requireNonNullElse(
                                step.getAttemptCount(), 0) == 0

                        && step.getExternalOperationId() == null

                        && !Boolean.TRUE.equals(
                                step.getRecoveryPending()));
    }

    // =====================================================
    // CLEAR REQUESTED ACTION
    // =====================================================

    public void clearRequestedAction(JobEntity job) {

        job.setRequestedAction(null);
        job.setActionRequestedAt(null);
    }

    // =====================================================
    // PREPARE STEP FOR RETRY
    // =====================================================

    private void prepareStepForRetry(
            JobStepEntity step,
            Instant now) {

        step.setStatus(JobStepStatus.RETRY_SCHEDULED);

        step.setNextRetryAt(now);

        // =================================================
        // RESET EXECUTION TIMESTAMPS
        // =================================================

        step.setStartedAt(null);
        step.setCompletedAt(null);
        step.setDurationMs(null);

        // =================================================
        // CLEAR PREVIOUS ERRORS
        // =================================================

        step.setErrorCode(null);
        step.setErrorMessage(null);

        // Preserve attemptCount.
        // Preserve idempotencyKey.
        // Preserve externalOperationId.
        // Preserve outputPayload.
    }

    // =====================================================
    // PREPARE JOB FOR RETRY
    // =====================================================

    private void prepareJobForRetry(
            JobEntity job,
            JobStepEntity step,
            Instant now) {

        // =================================================
        // UPDATE JOB STATUS
        // =================================================

        job.setStatus(JobStatus.RETRY_SCHEDULED);

        job.setCurrentStep(step.getStepName());

        job.setNextExecutionAt(now);

        job.setCompletedAt(null);

        // =================================================
        // CLEAR EXECUTION OWNERSHIP
        // =================================================

        job.setProcessorId(null);
        job.setLeaseUntil(null);

        // =================================================
        // CLEAR PREVIOUS ERRORS
        // =================================================

        job.setErrorCode(null);
        job.setErrorMessage(null);

        // =================================================
        // CLEAR PAUSED STATE
        // =================================================

        job.setPausedAt(null);
        job.setPausedFromStatus(null);

        clearRequestedAction(job);
    }

    // =====================================================
    // RESOURCE LOCK VALIDATION
    // =====================================================

    private void validateResourceLockOwnership(
            JobEntity job) {

        String lockKey = job.getResourceLockKey();

        if (lockKey == null || lockKey.isBlank()) {

            return;
        }

        boolean owned = jobResourceLockRepository

                .findByLockKeyForUpdate(lockKey)

                .map(lock -> Objects.equals(
                        lock.getOwnerJobId(),
                        job.getJobId()))

                .orElse(false);

        if (!owned) {

            throw new JobEngineException(
                    "RESOURCE_LOCK_OWNERSHIP_LOST",
                    "Job no longer owns its required resource lock");
        }
    }

    // =====================================================
    // FIND JOB WITH DATABASE LOCK
    // =====================================================

    private JobEntity findJobForUpdate(String jobId) {

        return jobRepository

                .findByJobIdForUpdate(jobId)

                .orElseThrow(
                        () -> new JobNotFoundException(jobId));
    }

    // =====================================================
    // LOAD JOB STEPS
    // =====================================================

    private List<JobStepEntity> loadSteps(String jobId) {

        return jobStepRepository

                .findAllByJobIdOrderByStepOrderAsc(jobId);
    }

    // =====================================================
    // FIND FIRST INCOMPLETE STEP
    // =====================================================

    private JobStepEntity findFirstIncompleteStep(
            String jobId) {

        return loadSteps(jobId)

                .stream()

                .filter(step ->
                        !step.getStatus().isSuccessful())

                .findFirst()

                .orElseThrow(() ->
                        new JobEngineException(
                                "JOB_STEP_NOT_FOUND",
                                "No incomplete execution step found"));
    }

    // =====================================================
    // SSE JOB EVENTS
    // =====================================================

    private void publishJobEvents(JobEntity job) {

        try {

            sseEventPublisher.publishJobState(job);

            sseEventPublisher.publishQueueUpdated(job);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish management SSE events: jobId={}",
                    job.getJobId(),
                    exception);
        }
    }

    // =====================================================
    // SSE SINGLE STEP EVENT
    // =====================================================

    private void publishStepEvent(
            JobEntity job,
            JobStepEntity step) {

        try {

            sseEventPublisher.publishStep(
                    JobSseEventType.JOB_STEP_UPDATED,
                    job,
                    step);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish step SSE event: jobId={}, step={}",
                    job.getJobId(),
                    step.getStepName(),
                    exception);
        }
    }

    // =====================================================
    // SSE MULTIPLE STEP EVENTS
    // =====================================================

    private void publishStepEvents(
            JobEntity job,
            List<JobStepEntity> steps) {

        if (steps == null || steps.isEmpty()) {

            return;
        }

        for (JobStepEntity step : steps) {

            publishStepEvent(job, step);
        }
    }

    // =====================================================
    // RESPONSE BUILDER
    // =====================================================

    private JobActionResponse response(
            JobEntity job,
            JobControlAction action,
            JobStatus previousStatus,
            boolean deferred,
            String message) {

        return JobActionResponse.builder()

                .jobId(job.getJobId())

                .action(action)

                .previousStatus(previousStatus)

                .currentStatus(job.getStatus())

                .requestedAction(job.getRequestedAction())

                .priority(job.getPriority())

                .deferred(deferred)

                .message(message)

                .nextExecutionAt(job.getNextExecutionAt())

                .timestamp(Instant.now())

                .build();
    }
}