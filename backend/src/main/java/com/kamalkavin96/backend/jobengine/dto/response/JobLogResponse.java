package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;

import lombok.Builder;

@Builder
public record JobLogResponse(

        Long id,

        String jobId,
        String stepName,
        String processorId,

        Integer attemptNumber,

        JobLogLevel logLevel,

        String message,

        Map<String, Object> metadata,

        Instant loggedAt

) {
}