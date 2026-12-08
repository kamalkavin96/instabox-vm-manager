package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.time.Instant;

@Builder
public record JobSubmissionResponse(

        String jobId,

        String jobType,

        Integer jobVersion,

        String jobName,

        String provider,

        String resourceId,

        String resourceName,

        JobStatus status,

        JobPriority priority,

        Integer progress,

        Integer totalSteps,

        Instant scheduledAt,

        Instant createdAt,

        String message

) {
}