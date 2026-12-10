package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresMetricsApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresMetricsResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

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

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenPostgresMetricsService {

    private final AivenPostgresMetricsApiClient metricsApiClient;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve PostgreSQL service monitoring metrics.
     */
    public AivenPostgresMetricsResponse getMetrics(

            Long credentialId,

            Long serviceId,

            String period) {

        AivenMetricsPeriod metricsPeriod = AivenMetricsPeriod.from(period);

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        JsonNode metrics = metricsApiClient.getMetrics(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                metricsPeriod);

        log.debug(
                "Retrieved PostgreSQL metrics for service {}, period {}",
                serviceId,
                metricsPeriod.getValue());

        return new AivenPostgresMetricsResponse(

                serviceId,

                context.organizationId(),

                context.projectId(),

                context.serviceName(),

                context.serviceType(),

                metricsPeriod,

                !metrics.isEmpty(),

                metrics,

                Instant.now());
    }

    /**
     * Prepare credential and service information.
     */
    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        AivenServiceEntity service = servicePersistenceService.findById(
                serviceId);

        if (!"pg".equals(service.getServiceType())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "The selected service is not PostgreSQL");
        }

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        return new OperationContext(

                apiToken,

                service.getProject().getOrganizationId(),

                service.getProject().getProjectId(),

                service.getServiceName(),

                service.getServiceType());
    }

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