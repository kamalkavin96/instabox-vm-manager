package com.kamalkavin96.backend.jobengine.dto.internal;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;

import lombok.Builder;

@Builder
public record JobExecutionClaim(

        String jobId,

        String jobType,

        Integer jobVersion,

        String provider,

        String accountId,

        String resourceId,

        String resourceName,

        String resourceLockKey,

        String stepName,

        Integer stepOrder,

        Integer attemptNumber,

        String processorId,

        Long fencingToken,

        String idempotencyKey,

        String externalOperationId,

        JobRecoveryStrategy recoveryStrategy,

        boolean recovering,

        Long timeoutSeconds,

        Instant startedAt,

        Instant deadline,

        Map<String, Object> input,

        Map<String, Object> state,

        Map<String, Object> previousStepOutput

) {
}