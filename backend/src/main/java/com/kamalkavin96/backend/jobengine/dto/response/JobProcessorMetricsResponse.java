package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;

import lombok.Builder;

@Builder
public record JobProcessorMetricsResponse(

        String processorId,

        JobProcessorStatus status,

        boolean ready,
        boolean acceptingJobs,
        boolean shuttingDown,

        int maxConcurrentExecutions,
        int activeExecutions,
        int availableExecutions,

        double utilizationPercentage,

        long completedExecutions,
        long failedExecutions,
        long totalExecutions,

        double successRate,

        long totalDispatchSignals,
        boolean dispatchRequested,

        Instant lastDispatchSignalAt,

        Map<String, Integer> providerExecutions,

        Instant timestamp

) {
}