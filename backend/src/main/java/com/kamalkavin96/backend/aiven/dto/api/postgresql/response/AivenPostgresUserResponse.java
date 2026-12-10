package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresUserEntity;

import java.time.Instant;

public record AivenPostgresUserResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String username,

        String userType,

        String passwordEncryptionType,

        Instant passwordUpdatedAt,

        Boolean replicationAllowed,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenPostgresUserResponse from(
            AivenPostgresUserEntity entity) {

        return new AivenPostgresUserResponse(

                entity.getId(),

                entity.getService().getId(),

                entity.getService()
                        .getProject()
                        .getOrganizationId(),

                entity.getService()
                        .getProject()
                        .getProjectId(),

                entity.getService().getServiceName(),

                entity.getUsername(),

                entity.getUserType(),

                entity.getPasswordEncryptionType(),

                entity.getPasswordUpdatedAt(),

                entity.getReplicationAllowed(),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}