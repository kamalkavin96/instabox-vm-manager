package com.kamalkavin96.backend.jobengine.mapper;

import com.kamalkavin96.backend.jobengine.dto.response.JobSubmissionResponse;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;

public final class JobMapper {

    private JobMapper() {
    }

    public static JobSubmissionResponse toSubmissionResponse(
            JobEntity entity,
            String message) {

        return JobSubmissionResponse.builder()
                .jobId(entity.getJobId())
                .jobType(entity.getJobType())
                .jobVersion(entity.getJobVersion())
                .jobName(entity.getJobName())
                .provider(entity.getProvider())
                .resourceId(entity.getResourceId())
                .resourceName(entity.getResourceName())
                .status(entity.getStatus())
                .priority(entity.getPriority())
                .progress(entity.getProgress())
                .totalSteps(entity.getTotalSteps())
                .scheduledAt(entity.getNextExecutionAt())
                .createdAt(entity.getCreatedAt())
                .message(message)
                .build();
    }
}