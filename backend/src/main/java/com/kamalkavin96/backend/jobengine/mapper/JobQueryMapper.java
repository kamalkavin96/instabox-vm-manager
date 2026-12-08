package com.kamalkavin96.backend.jobengine.mapper;

import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.entity.*;

@Component
public class JobQueryMapper {

    public JobSummaryResponse toSummary(JobEntity job) {

        return JobSummaryResponse.builder()

                .jobId(job.getJobId())
                .parentJobId(job.getParentJobId())

                .jobType(job.getJobType())
                .jobVersion(job.getJobVersion())
                .jobName(job.getJobName())

                .provider(job.getProvider())
                .accountId(job.getAccountId())
                .resourceId(job.getResourceId())
                .resourceName(job.getResourceName())

                .executionType(job.getExecutionType())
                .status(job.getStatus())
                .priority(job.getPriority())
                .priorityWeight(job.getPriorityWeight())

                .progress(job.getProgress())
                .totalSteps(job.getTotalSteps())
                .completedSteps(job.getCompletedSteps())

                .currentStep(job.getCurrentStep())
                .processorId(job.getProcessorId())

                .retryCount(job.getRetryCount())
                .maxRetries(job.getMaxRetries())

                .requestedAction(job.getRequestedAction())
                .actionRequestedAt(job.getActionRequestedAt())

                .pausedFromStatus(job.getPausedFromStatus())
                .pausedAt(job.getPausedAt())
                .cancelledAt(job.getCancelledAt())

                .errorCode(job.getErrorCode())
                .errorMessage(job.getErrorMessage())

                .createdBy(job.getCreatedBy())

                .nextExecutionAt(job.getNextExecutionAt())
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .startedAt(job.getStartedAt())
                .completedAt(job.getCompletedAt())

                .durationMs(
                        calculateDuration(
                                job.getStartedAt(),
                                job.getCompletedAt()
                        )
                )

                .build();
    }

    public JobDetailsResponse toDetails(JobEntity job) {

        return JobDetailsResponse.builder()

                .summary(toSummary(job))

                .description(job.getDescription())

                .correlationId(job.getCorrelationId())
                .resourceLockKey(job.getResourceLockKey())

                .fencingToken(job.getFencingToken())

                .leaseUntil(job.getLeaseUntil())
                .lastHeartbeatAt(job.getLastHeartbeatAt())

                .inputPayload(job.getInputPayload())
                .contextPayload(job.getContextPayload())
                .outputPayload(job.getOutputPayload())

                .build();
    }

    public JobStepResponse toStep(JobStepEntity step) {

        return JobStepResponse.builder()

                .jobId(step.getJobId())

                .stepName(step.getStepName())
                .displayName(step.getDisplayName())

                .stepOrder(step.getStepOrder())
                .status(step.getStatus())

                .progressWeight(step.getProgressWeight())

                .attemptCount(step.getAttemptCount())
                .maxAttempts(step.getMaxAttempts())
                .retryCount(step.getRetryCount())
                .pollCount(step.getPollCount())

                .timeoutSeconds(step.getTimeoutSeconds())
                .maxWaitingSeconds(step.getMaxWaitingSeconds())

                .recoveryStrategy(step.getRecoveryStrategy())

                .recoveryPending(
                        Boolean.TRUE.equals(
                                step.getRecoveryPending()
                        )
                )

                .externalOperationId(
                        step.getExternalOperationId()
                )

                .errorCode(step.getErrorCode())
                .errorMessage(step.getErrorMessage())

                .waitingSince(step.getWaitingSince())
                .nextRetryAt(step.getNextRetryAt())

                .startedAt(step.getStartedAt())
                .completedAt(step.getCompletedAt())
                .durationMs(step.getDurationMs())

                .inputPayload(step.getInputPayload())
                .outputPayload(step.getOutputPayload())
                .retryPolicy(step.getRetryPolicy())

                .build();
    }

    public JobAttemptResponse toAttempt(
            JobAttemptEntity attempt) {

        return JobAttemptResponse.builder()

                .id(attempt.getId())

                .jobId(attempt.getJobId())
                .stepName(attempt.getStepName())
                .processorId(attempt.getProcessorId())

                .attemptNumber(attempt.getAttemptNumber())
                .fencingToken(attempt.getFencingToken())

                .status(attempt.getStatus())

                .startedAt(attempt.getStartedAt())
                .completedAt(attempt.getCompletedAt())

                .durationMs(attempt.getDurationMs())

                .errorCode(attempt.getErrorCode())
                .errorMessage(attempt.getErrorMessage())

                .metadata(attempt.getMetadata())

                .build();
    }

    public JobLogResponse toLog(JobLogEntity log) {

        return JobLogResponse.builder()

                .id(log.getId())

                .jobId(log.getJobId())
                .stepName(log.getStepName())
                .processorId(log.getProcessorId())

                .attemptNumber(log.getAttemptNumber())

                .logLevel(log.getLogLevel())
                .message(log.getMessage())

                .metadata(log.getMetadata())

                .loggedAt(log.getLoggedAt())

                .build();
    }

    private Long calculateDuration(
            Instant startedAt,
            Instant completedAt) {

        if (startedAt == null) {
            return null;
        }

        Instant end = completedAt != null
                ? completedAt
                : Instant.now();

        return Math.max(
                0L,
                Duration.between(startedAt, end).toMillis()
        );
    }
}