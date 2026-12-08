package com.kamalkavin96.backend.jobengine.kafka;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.enums.JobEventType;

import lombok.Builder;

@Builder
public record JobEvent(

        String eventId,

        String jobId,

        String jobType,

        Integer jobVersion,

        String provider,

        JobEventType eventType,

        String correlationId,

        Instant createdAt

) {
}