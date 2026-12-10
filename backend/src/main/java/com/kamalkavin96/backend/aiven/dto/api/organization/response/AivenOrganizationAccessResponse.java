package com.kamalkavin96.backend.aiven.dto.api.organization.response;

import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationAccessEntity;

import java.time.Instant;

public record AivenOrganizationAccessResponse(

        Long id,

        Long credentialId,

        String credentialName,

        boolean credentialEnabled,

        Instant credentialExpiresAt,

        String organizationId,

        String organizationName,

        boolean accessible,

        Instant lastSeenAt,

        Instant syncedAt

) {

    public static AivenOrganizationAccessResponse from(
            AivenOrganizationAccessEntity entity) {

        return new AivenOrganizationAccessResponse(

                entity.getId(),

                entity.getCredential().getId(),

                entity.getCredential().getName(),

                entity.getCredential().isEnabled(),

                entity.getCredential().getExpiresAt(),

                entity.getOrganization().getOrganizationId(),

                entity.getOrganization().getOrganizationName(),

                entity.isAccessible(),

                entity.getLastSeenAt(),

                entity.getSyncedAt());
    }
}