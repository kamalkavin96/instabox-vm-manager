package com.kamalkavin96.backend.jobengine.dto.internal;

import java.time.Instant;
import java.util.Map;

import lombok.Builder;

@Builder
public record JobOutboxClaim(

        String eventId,
        String jobId,
        String topic,
        String messageKey,
        Map<String, Object> payload,
        String publisherId,
        Integer attemptNumber,
        Instant leaseUntil

) {
}