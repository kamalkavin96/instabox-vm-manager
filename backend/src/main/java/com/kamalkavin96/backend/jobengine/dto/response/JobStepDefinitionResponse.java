package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;

import lombok.Builder;

@Builder
public record JobStepDefinitionResponse(

        String stepName,

        String displayName,

        String description,

        Integer stepOrder,

        Integer progressWeight,

        Long timeoutSeconds,

        Long maxWaitingSeconds,

        Integer maxAttempts,

        JobRecoveryStrategy recoveryStrategy

) {
}