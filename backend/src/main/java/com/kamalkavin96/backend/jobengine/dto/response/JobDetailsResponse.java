package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import lombok.Builder;

@Builder
public record JobDetailsResponse(

        JobSummaryResponse summary,

        String description,

        String correlationId,
        String resourceLockKey,

        Long fencingToken,

        Instant leaseUntil,
        Instant lastHeartbeatAt,

        Map<String, Object> inputPayload,
        Map<String, Object> contextPayload,
        Map<String, Object> outputPayload

) {
}