package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConfigEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenKafkaConfigResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceVersion,

        String defaultVersion,

        String latestAvailableVersion,

        JsonNode userConfig,

        JsonNode configSchema,

        Instant configSyncedAt,

        Instant schemaSyncedAt,

        Instant createdAt,

        Instant updatedAt,

        Long version

) {

    public static AivenKafkaConfigResponse from(
            AivenKafkaConfigEntity entity) {

        var service = entity.getService();

        var project = service.getProject();

        return new AivenKafkaConfigResponse(

                entity.getId(),

                service.getId(),

                project.getOrganizationId(),

                project.getProjectId(),

                service.getServiceName(),

                entity.getServiceVersion(),

                entity.getDefaultVersion(),

                entity.getLatestAvailableVersion(),

                entity.getUserConfig(),

                entity.getConfigSchema(),

                entity.getConfigSyncedAt(),

                entity.getSchemaSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt(),

                entity.getVersion()
        );
    }

    @Override
    public String toString() {

        return "AivenKafkaConfigResponse[REDACTED]";
    }
}