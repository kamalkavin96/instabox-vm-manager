package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaTopicEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenKafkaTopicResponse(

        Long id,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String topicName,

        Integer partitions,

        Integer replication,

        String state,

        String cleanupPolicy,

        Integer minInsyncReplicas,

        Long retentionBytes,

        Long retentionHours,

        Boolean remoteStorageEnabled,

        Boolean disklessEnabled,

        String ownerUserGroupId,

        String topicDescription,

        JsonNode tags,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenKafkaTopicResponse from(
            AivenKafkaTopicEntity entity) {

        var service = entity.getService();

        var project = service.getProject();

        return new AivenKafkaTopicResponse(

                entity.getId(),

                service.getId(),

                project.getOrganizationId(),

                project.getProjectId(),

                service.getServiceName(),

                entity.getTopicName(),

                entity.getPartitions(),

                entity.getReplication(),

                entity.getState(),

                entity.getCleanupPolicy(),

                entity.getMinInsyncReplicas(),

                entity.getRetentionBytes(),

                entity.getRetentionHours(),

                entity.getRemoteStorageEnabled(),

                entity.getDisklessEnabled(),

                entity.getOwnerUserGroupId(),

                entity.getTopicDescription(),

                entity.getTags(),

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}