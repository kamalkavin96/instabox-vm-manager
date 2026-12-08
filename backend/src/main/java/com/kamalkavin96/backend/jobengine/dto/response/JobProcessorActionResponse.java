package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;

import lombok.Builder;

@Builder
public record JobProcessorActionResponse(

        String processorId,

        String action,

        JobProcessorStatus previousStatus,

        JobProcessorStatus currentStatus,

        boolean acceptingJobs,

        int activeExecutions,

        String message,

        Instant timestamp

) {
}