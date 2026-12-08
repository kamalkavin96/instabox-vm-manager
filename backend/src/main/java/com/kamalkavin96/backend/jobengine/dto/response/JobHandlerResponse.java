package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;

import lombok.Builder;

import java.util.List;

@Builder
public record JobHandlerResponse(

        String jobType,

        Integer version,

        String displayName,

        String description,

        String provider,

        String category,

        JobExecutionType executionType,

        Boolean resourceLockRequired,

        Boolean enabled,

        Boolean supported,

        Integer totalSteps,

        List<JobStepDefinitionResponse> steps

) {
}