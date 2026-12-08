package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.enums.JobControlAction;
import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;
import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

@Builder
public record JobSummaryResponse(

        String jobId,
        String parentJobId,

        String jobType,
        Integer jobVersion,
        String jobName,

        String provider,
        String accountId,
        String resourceId,
        String resourceName,

        JobExecutionType executionType,
        JobStatus status,
        JobPriority priority,

        Integer priorityWeight,
        Integer progress,
        Integer totalSteps,
        Integer completedSteps,

        String currentStep,
        String processorId,

        Integer retryCount,
        Integer maxRetries,

        JobControlAction requestedAction,
        Instant actionRequestedAt,

        JobStatus pausedFromStatus,
        Instant pausedAt,
        Instant cancelledAt,

        String errorCode,
        String errorMessage,

        String createdBy,

        Instant nextExecutionAt,
        Instant createdAt,
        Instant updatedAt,
        Instant startedAt,
        Instant completedAt,

        Long durationMs

) {
}