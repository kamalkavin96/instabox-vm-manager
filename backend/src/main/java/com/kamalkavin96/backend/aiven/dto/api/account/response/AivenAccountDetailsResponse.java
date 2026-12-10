package com.kamalkavin96.backend.aiven.dto.api.account.response;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountEntity;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

public record AivenAccountDetailsResponse(

        Long id,

        String accountId,

        String accountName,

        String organizationId,

        String parentAccountId,

        String rootAccountId,

        String tenantId,

        String accountOwnerTeamId,

        String primaryBillingGroupId,

        JsonNode features,

        String description,

        boolean enabled,

        Instant accountCreatedAt,

        Instant accountUpdatedAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenAccountDetailsResponse from(
            AivenAccountEntity entity) {

        return new AivenAccountDetailsResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getAccountName(),

                entity.getOrganizationId(),

                entity.getParentAccountId(),

                entity.getRootAccountId(),

                entity.getTenantId(),

                entity.getAccountOwnerTeamId(),

                entity.getPrimaryBillingGroupId(),

                entity.getFeatures(),

                entity.getDescription(),

                entity.isEnabled(),

                entity.getAccountCreatedAt(),

                entity.getAccountUpdatedAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt()
        );
    }
}