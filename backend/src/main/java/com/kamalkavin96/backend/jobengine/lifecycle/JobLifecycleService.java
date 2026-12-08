package com.kamalkavin96.backend.jobengine.lifecycle;

import java.time.Instant;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.core.JobLifecycleHandler;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class JobLifecycleService {

    private final JobLifecycleRegistry lifecycleRegistry;

    // =====================================================
    // HANDLE JOB STATUS TRANSITION
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void onStatusChanged(
            JobEntity job,
            JobStatus previousStatus) {

        Objects.requireNonNull(
                job,
                "Job is required");

        Objects.requireNonNull(
                previousStatus,
                "Previous job status is required");

        JobStatus currentStatus = Objects.requireNonNull(
                job.getStatus(),
                "Current job status is required");

        if (previousStatus == currentStatus) {
            return;
        }

        if (!requiresLifecycleCallback(
                previousStatus,
                currentStatus)) {

            return;
        }

        lifecycleRegistry
                .findHandler(
                        job.getJobType(),
                        job.getJobVersion())
                .ifPresent(handler ->
                        invokeHandler(
                                handler,
                                createContext(
                                        job,
                                        previousStatus)));
    }

    // =====================================================
    // INVOKE PROVIDER LIFECYCLE HANDLER
    // =====================================================

    private void invokeHandler(
            JobLifecycleHandler handler,
            JobLifecycleContext context) {

        log.debug(
                "Invoking lifecycle handler. "
                        + "Job: {}, previous: {}, current: {}",
                context.jobId(),
                context.previousStatus(),
                context.currentStatus());

        switch (context.currentStatus()) {

            case COMPLETED ->
                    handler.onCompleted(context);

            case FAILED ->
                    handler.onFailed(context);

            case CANCELLED ->
                    handler.onCancelled(context);

            case PAUSED ->
                    handler.onPaused(context);

            case RECOVERY_REQUIRED ->
                    handler.onRecoveryRequired(context);

            default -> {

                if (isResumeTransition(
                        context.previousStatus(),
                        context.currentStatus())) {

                    handler.onResumed(context);
                }
            }
        }
    }

    // =====================================================
    // CHECK WHETHER CALLBACK IS REQUIRED
    // =====================================================

    private boolean requiresLifecycleCallback(
            JobStatus previousStatus,
            JobStatus currentStatus) {

        return switch (currentStatus) {

            case COMPLETED,
                 FAILED,
                 CANCELLED,
                 PAUSED,
                 RECOVERY_REQUIRED -> true;

            default -> isResumeTransition(
                    previousStatus,
                    currentStatus);
        };
    }

    // =====================================================
    // CHECK RESUME / RECOVERY TRANSITION
    // =====================================================

    private boolean isResumeTransition(
            JobStatus previousStatus,
            JobStatus currentStatus) {

        boolean previouslyInactive =

                previousStatus == JobStatus.PAUSED

                || previousStatus == JobStatus.RECOVERY_REQUIRED

                || previousStatus == JobStatus.FAILED;

        boolean currentlyExecutable =

                currentStatus == JobStatus.QUEUED

                || currentStatus == JobStatus.WAITING

                || currentStatus == JobStatus.RETRY_SCHEDULED;

        return previouslyInactive
                && currentlyExecutable;
    }

    // =====================================================
    // BUILD LIFECYCLE CONTEXT
    // =====================================================

    private JobLifecycleContext createContext(
            JobEntity job,
            JobStatus previousStatus) {

        return JobLifecycleContext.builder()

                .jobId(job.getJobId())

                .jobType(job.getJobType())

                .jobVersion(job.getJobVersion())

                .provider(job.getProvider())

                .accountId(job.getAccountId())

                .resourceId(job.getResourceId())

                .resourceName(job.getResourceName())

                .resourceLockKey(job.getResourceLockKey())

                .previousStatus(previousStatus)

                .currentStatus(job.getStatus())

                .currentStep(job.getCurrentStep())

                .errorCode(job.getErrorCode())

                .errorMessage(job.getErrorMessage())

                .input(job.getInputPayload())

                .state(job.getContextPayload())

                .output(job.getOutputPayload())

                .timestamp(Instant.now())

                .build();
    }
}