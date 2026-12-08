package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.time.Instant;

@Builder
public record JobQueueItemResponse(

        String jobId,

        String jobType,

        Integer jobVersion,

        String jobName,

        String provider,

        String accountId,

        String resourceId,

        String resourceName,

        JobStatus status,

        JobPriority priority,

        Integer priorityWeight,

        Integer progress,

        Integer totalSteps,

        Integer completedSteps,

        String currentStep,

        Integer retryCount,

        Integer maxRetries,

        Instant createdAt,

        Instant nextExecutionAt,

        long ageSeconds,

        boolean dueForExecution,

        boolean providerEnabled

) {
}