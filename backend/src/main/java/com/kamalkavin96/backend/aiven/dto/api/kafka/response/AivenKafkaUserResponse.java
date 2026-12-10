package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaUserEntity;

import java.time.Instant;

public record AivenKafkaUserResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String username,

        String userType,

        String passwordEncryptionType,

        Instant passwordUpdatedAt,

        Instant expiringCertificateNotValidAfterAt,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenKafkaUserResponse from(
            AivenKafkaUserEntity entity) {

        var service = entity.getService();

        var project = service.getProject();

        return new AivenKafkaUserResponse(

                entity.getId(),

                service.getId(),

                project.getOrganizationId(),

                project.getProjectId(),

                service.getServiceName(),

                entity.getUsername(),

                entity.getUserType(),

                entity.getPasswordEncryptionType(),

                entity.getPasswordUpdatedAt(),

                entity.getExpiringCertificateNotValidAfterAt(),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt()
        );
    }
}