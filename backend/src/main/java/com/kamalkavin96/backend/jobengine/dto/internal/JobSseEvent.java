package com.kamalkavin96.backend.jobengine.dto.internal;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;

import lombok.Builder;

@Builder
public record JobSseEvent(

        String eventId,

        JobSseEventType eventType,

        String jobId,

        String provider,

        String stepName,

        String processorId,

        Object data,

        Instant timestamp

) {
}