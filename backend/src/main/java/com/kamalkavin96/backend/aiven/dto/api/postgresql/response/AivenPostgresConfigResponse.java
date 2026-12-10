package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresConfigEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenPostgresConfigResponse(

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

    public static AivenPostgresConfigResponse from(
            AivenPostgresConfigEntity entity) {

        return new AivenPostgresConfigResponse(

                entity.getId(),

                entity.getService().getId(),

                entity.getService()
                        .getProject()
                        .getOrganizationId(),

                entity.getService()
                        .getProject()
                        .getProjectId(),

                entity.getService().getServiceName(),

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

        return "AivenPostgresConfigResponse[serviceId="
                + serviceId + "]";
    }
}