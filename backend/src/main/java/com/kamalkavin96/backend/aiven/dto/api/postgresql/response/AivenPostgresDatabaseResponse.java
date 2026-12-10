package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresDatabaseEntity;

import java.time.Instant;

public record AivenPostgresDatabaseResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String databaseName,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenPostgresDatabaseResponse from(
            AivenPostgresDatabaseEntity entity) {

        return new AivenPostgresDatabaseResponse(

                entity.getId(),

                entity.getService().getId(),

                entity.getService()
                        .getProject()
                        .getOrganizationId(),

                entity.getService()
                        .getProject()
                        .getProjectId(),

                entity.getService().getServiceName(),

                entity.getDatabaseName(),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}