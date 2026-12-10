package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenPostgresMetricsResponse(

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceType,

        AivenMetricsPeriod period,

        boolean metricsAvailable,

        JsonNode metrics,

        Instant fetchedAt

) {

    @Override
    public String toString() {

        return "AivenPostgresMetricsResponse[serviceId="
                + serviceId
                + ", period="
                + period
                + "]";
    }
}