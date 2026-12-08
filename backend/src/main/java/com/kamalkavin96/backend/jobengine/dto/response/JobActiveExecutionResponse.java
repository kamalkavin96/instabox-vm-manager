package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;

import lombok.Builder;

@Builder
public record JobActiveExecutionResponse(

        String jobId,
        String jobType,
        Integer jobVersion,

        String provider,
        String accountId,

        String resourceId,
        String resourceName,

        String stepName,
        Integer stepOrder,
        Integer attemptNumber,

        String processorId,
        Long fencingToken,

        JobRecoveryStrategy recoveryStrategy,
        boolean recovering,

        Long timeoutSeconds,

        Instant startedAt,
        Instant registeredAt,
        Instant deadline,

        long elapsedMs,
        Long remainingMs,

        boolean deadlineExceeded,

        String threadName,
        boolean virtualThread,
        boolean threadInterrupted,

        String threadState

) {
}