package com.kamalkavin96.backend.aiven.dto.api.service.response;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceAccessEntity;

import java.time.Instant;

public record AivenServiceAccessResponse(

        Long id,

        Long credentialId,

        String credentialName,

        boolean credentialEnabled,

        Instant credentialExpiresAt,

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String serviceType,

        boolean accessible,

        Instant lastSeenAt,

        Instant syncedAt

) {

    public static AivenServiceAccessResponse from(
            AivenServiceAccessEntity entity) {

        return new AivenServiceAccessResponse(

                entity.getId(),

                entity.getCredential().getId(),

                entity.getCredential().getName(),

                entity.getCredential().isEnabled(),

                entity.getCredential().getExpiresAt(),

                entity.getService().getId(),

                entity.getService()
                        .getProject()
                        .getOrganizationId(),

                entity.getService()
                        .getProject()
                        .getProjectId(),

                entity.getService().getServiceName(),

                entity.getService().getServiceType(),

                entity.isAccessible(),

                entity.getLastSeenAt(),

                entity.getSyncedAt());
    }
}