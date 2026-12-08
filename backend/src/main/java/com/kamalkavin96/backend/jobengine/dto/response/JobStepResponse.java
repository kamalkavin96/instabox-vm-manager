package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;
import com.kamalkavin96.backend.jobengine.enums.JobStepStatus;

import lombok.Builder;

@Builder
public record JobStepResponse(

        String jobId,

        String stepName,
        String displayName,

        Integer stepOrder,
        JobStepStatus status,

        Integer progressWeight,

        Integer attemptCount,
        Integer maxAttempts,
        Integer retryCount,
        Integer pollCount,

        Long timeoutSeconds,
        Long maxWaitingSeconds,

        JobRecoveryStrategy recoveryStrategy,
        boolean recoveryPending,

        String externalOperationId,

        String errorCode,
        String errorMessage,

        Instant waitingSince,
        Instant nextRetryAt,

        Instant startedAt,
        Instant completedAt,

        Long durationMs,

        Map<String, Object> inputPayload,
        Map<String, Object> outputPayload,
        Map<String, Object> retryPolicy

) {
}