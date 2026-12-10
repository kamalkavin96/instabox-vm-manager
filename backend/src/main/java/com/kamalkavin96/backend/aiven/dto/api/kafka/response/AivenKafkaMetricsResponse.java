package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenKafkaMetricsResponse(

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceType,

        AivenMetricsPeriod period,

        String topicName,

        boolean metricsAvailable,

        JsonNode metrics,

        Instant fetchedAt

) {

    @Override
    public String toString() {

        return "AivenKafkaMetricsResponse[serviceId="
                + serviceId
                + ", period="
                + period
                + "]";
    }
}