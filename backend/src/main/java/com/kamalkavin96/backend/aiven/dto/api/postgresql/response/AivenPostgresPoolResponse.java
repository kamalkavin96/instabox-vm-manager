package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresPoolEntity;

import java.time.Instant;

public record AivenPostgresPoolResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String poolName,

        String databaseName,

        String username,

        String poolMode,

        Integer poolSize,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenPostgresPoolResponse from(
            AivenPostgresPoolEntity entity) {

        return new AivenPostgresPoolResponse(

                entity.getId(),

                entity.getService().getId(),

                entity.getService()
                        .getProject()
                        .getOrganizationId(),

                entity.getService()
                        .getProject()
                        .getProjectId(),

                entity.getService().getServiceName(),

                entity.getPoolName(),

                entity.getDatabaseName(),

                entity.getUsername(),

                entity.getPoolMode(),

                entity.getPoolSize(),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt()
        );
    }
}