package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaAclEntity;

import java.time.Instant;

public record AivenKafkaAclResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String aclId,

        String username,

        String topic,

        String permission,

        boolean wildcard,

        boolean administrative,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenKafkaAclResponse from(
            AivenKafkaAclEntity entity) {

        var service = entity.getService();

        var project = service.getProject();

        boolean wildcard =
                containsWildcard(entity.getUsername())
                        || containsWildcard(entity.getTopic());

        return new AivenKafkaAclResponse(

                entity.getId(),

                service.getId(),

                project.getOrganizationId(),

                project.getProjectId(),

                service.getServiceName(),

                entity.getAclId(),

                entity.getUsername(),

                entity.getTopic(),

                entity.getPermission(),

                wildcard,

                "admin".equals(entity.getPermission()),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt()
        );
    }

    private static boolean containsWildcard(String value) {

        return value != null
                && (value.contains("*")
                || value.contains("?"));
    }
}