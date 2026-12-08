package com.kamalkavin96.backend.jobengine.dto.response;

import java.time.Instant;

import lombok.Builder;

@Builder
public record JobSseStatisticsResponse(

        boolean enabled,

        int activeConnections,

        int maxConnections,

        int availableConnections,

        long totalConnections,

        long totalDisconnectedConnections,

        long totalPublishedEvents,

        long totalDeliveredEvents,

        long totalFailedDeliveries,

        long totalDroppedConnections,

        Instant timestamp

) {
}