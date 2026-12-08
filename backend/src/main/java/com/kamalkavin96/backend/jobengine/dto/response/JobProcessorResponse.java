package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;

import lombok.Builder;

@Builder
public record JobProcessorResponse(

        String processorId,
        String processorName,

        String hostname,
        String ipAddress,
        Long processId,

        String applicationVersion,
        String javaVersion,

        JobProcessorStatus status,

        boolean currentInstance,
        boolean acceptingJobs,

        Integer consumerConcurrency,
        Integer maxConcurrentExecutions,
        Integer activeExecutions,

        Long completedExecutions,
        Long failedExecutions,

        Instant startedAt,
        Instant lastHeartbeatAt,
        Instant stoppedAt,

        Long uptimeSeconds,

        Map<String, Object> metadata

) {
}