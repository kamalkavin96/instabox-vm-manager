package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaMetricsApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaMetricsResponse;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenKafkaMetricsService {

    private static final Pattern TOPIC_NAME_PATTERN = Pattern.compile("[a-zA-Z0-9._-]{1,249}");

    private final AivenKafkaMetricsApiClient metricsApiClient;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve Kafka service or topic monitoring metrics.
     */
    public AivenKafkaMetricsResponse getMetrics(

            Long credentialId,

            Long serviceId,

            String period,

            String topicName) {

        AivenMetricsPeriod metricsPeriod = AivenMetricsPeriod.from(period);

        String normalizedTopicName = validateTopicName(topicName);

        OperationContext context = prepareOperation(

                credentialId,

                serviceId);

        JsonNode metrics = metricsApiClient.getMetrics(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                metricsPeriod,

                normalizedTopicName);

        log.debug(

                "Retrieved Kafka metrics for service {}, period {}, topic {}",

                serviceId,

                metricsPeriod.getValue(),

                normalizedTopicName);

        return new AivenKafkaMetricsResponse(

                serviceId,

                context.organizationId(),

                context.projectId(),

                context.serviceName(),

                context.serviceType(),

                metricsPeriod,

                normalizedTopicName,

                !metrics.isEmpty(),

                metrics,

                Instant.now());
    }

    /**
     * Validate the optional Kafka topic name.
     */
    private String validateTopicName(String topicName) {

        if (topicName == null || topicName.isBlank()) {

            return null;
        }

        String normalized = topicName.trim();

        if (!TOPIC_NAME_PATTERN.matcher(normalized).matches()

                || ".".equals(normalized)

                || "..".equals(normalized)) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Invalid Kafka topic name");
        }

        return normalized;
    }

    /**
     * Prepare and validate credential and service information.
     */
    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        var service = servicePersistenceService.findById(
                serviceId);

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "The selected service is not Kafka");
        }

        if (!servicePersistenceService.hasAccess(

                credentialId,

                serviceId)) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Synchronize service access before retrieving Kafka metrics");
        }

        var credential = credentialPersistenceService.findById(
                credentialId);

        return new OperationContext(

                credentialService.getApiToken(credential),

                service.getProject().getOrganizationId(),

                service.getProject().getProjectId(),

                service.getServiceName(),

                service.getServiceType());
    }

    /**
     * Internal context used during the provider operation.
     */
    private record OperationContext(

            String apiToken,

            String organizationId,

            String projectId,

            String serviceName,

            String serviceType

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}