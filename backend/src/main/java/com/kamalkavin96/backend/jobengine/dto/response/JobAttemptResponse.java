package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobAttemptStatus;

import lombok.Builder;

@Builder
public record JobAttemptResponse(

        Long id,

        String jobId,
        String stepName,
        String processorId,

        Integer attemptNumber,
        Long fencingToken,

        JobAttemptStatus status,

        Instant startedAt,
        Instant completedAt,

        Long durationMs,

        String errorCode,
        String errorMessage,

        Map<String, Object> metadata

) {
}