package com.kamalkavin96.backend.aiven.dto.api.project.response;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenProjectDetailsResponse(

        Long id,

        String projectId,

        String organizationId,

        String accountId,

        String parentId,

        String billingGroupId,

        Integer basePort,

        JsonNode tags,

        JsonNode features,

        JsonNode techEmails,

        JsonNode endOfLifeExtension,

        String description,

        boolean enabled,

        boolean detailsFetched,

        Instant detailsSyncedAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenProjectDetailsResponse from(
            AivenProjectEntity entity) {

        return new AivenProjectDetailsResponse(

                entity.getId(),

                entity.getProjectId(),

                entity.getOrganizationId(),

                entity.getAccountId(),

                entity.getParentId(),

                entity.getBillingGroupId(),

                entity.getBasePort(),

                entity.getTags(),

                entity.getFeatures(),

                entity.getTechEmails(),

                entity.getEndOfLifeExtension(),

                entity.getDescription(),

                entity.isEnabled(),

                entity.isDetailsFetched(),

                entity.getDetailsSyncedAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt()
        );
    }
}