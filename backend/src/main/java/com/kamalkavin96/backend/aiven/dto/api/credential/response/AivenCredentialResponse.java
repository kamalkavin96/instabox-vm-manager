package com.kamalkavin96.backend.aiven.dto.api.credential.response;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import java.time.Instant;

public record AivenCredentialResponse(

        Long id,

        String name,

        String maskedToken,

        String description,

        boolean enabled,

        Instant expiresAt,

        Instant lastValidatedAt,

        String lastValidationStatus,

        Instant lastSyncedAt,

        Instant createdAt,

        Instant updatedAt

) {

    public static AivenCredentialResponse from(
            AivenCredentialEntity entity) {

        return new AivenCredentialResponse(

                entity.getId(),

                entity.getName(),

                "********" + entity.getTokenSuffix(),

                entity.getDescription(),

                entity.isEnabled(),

                entity.getExpiresAt(),

                entity.getLastValidatedAt(),

                entity.getLastValidationStatus(),

                entity.getLastSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }
}