package com.kamalkavin96.backend.aiven.dto.api.service.response;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenServiceDetailsResponse(

        Long id,

        Long localProjectId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceType,

        String serviceVersion,

        String plan,

        String cloudName,

        String cloudDescription,

        String state,

        Integer nodeCount,

        Integer nodeCpuCount,

        Long nodeMemoryMb,

        Long diskSpaceMb,

        Boolean terminationProtection,

        String projectVpcId,

        JsonNode maintenance,

        JsonNode tags,

        String description,

        boolean enabled,

        boolean detailsFetched,

        Instant serviceCreatedAt,

        Instant serviceUpdatedAt,

        Instant detailsSyncedAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenServiceDetailsResponse from(
            AivenServiceEntity entity) {

        return new AivenServiceDetailsResponse(

                entity.getId(),

                entity.getProject().getId(),

                entity.getProject().getOrganizationId(),

                entity.getProject().getProjectId(),

                entity.getServiceName(),

                entity.getServiceType(),

                entity.getServiceVersion(),

                entity.getPlan(),

                entity.getCloudName(),

                entity.getCloudDescription(),

                entity.getState(),

                entity.getNodeCount(),

                entity.getNodeCpuCount(),

                entity.getNodeMemoryMb(),

                entity.getDiskSpaceMb(),

                entity.getTerminationProtection(),

                entity.getProjectVpcId(),

                entity.getMaintenance(),

                entity.getTags(),

                entity.getDescription(),

                entity.isEnabled(),

                entity.isDetailsFetched(),

                entity.getServiceCreatedAt(),

                entity.getServiceUpdatedAt(),

                entity.getDetailsSyncedAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}