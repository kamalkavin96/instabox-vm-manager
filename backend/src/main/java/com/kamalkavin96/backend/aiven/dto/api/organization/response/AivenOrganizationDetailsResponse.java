package com.kamalkavin96.backend.aiven.dto.api.organization.response;

import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationEntity;

import java.time.Instant;

public record AivenOrganizationDetailsResponse(

        Long id,

        String organizationId,

        String organizationName,

        String accountId,

        String defaultGovernanceUserGroupId,

        String tier,

        String description,

        boolean enabled,

        Instant organizationCreatedAt,

        Instant organizationUpdatedAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenOrganizationDetailsResponse from(
            AivenOrganizationEntity entity) {

        return new AivenOrganizationDetailsResponse(

                entity.getId(),

                entity.getOrganizationId(),

                entity.getOrganizationName(),

                entity.getAccountId(),

                entity.getDefaultGovernanceUserGroupId(),

                entity.getTier(),

                entity.getDescription(),

                entity.isEnabled(),

                entity.getOrganizationCreatedAt(),

                entity.getOrganizationUpdatedAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}