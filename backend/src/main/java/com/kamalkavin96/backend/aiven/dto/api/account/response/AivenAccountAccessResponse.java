package com.kamalkavin96.backend.aiven.dto.api.account.response;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountAccessEntity;

import java.time.Instant;

public record AivenAccountAccessResponse(

        Long id,

        Long credentialId,

        String credentialName,

        boolean credentialEnabled,

        String accountId,

        String accountName,

        String accessSource,

        Boolean accountMember,

        Boolean accountOwner,

        boolean accessible,

        Instant lastSeenAt,

        Instant syncedAt

) {

    public static AivenAccountAccessResponse from(
            AivenAccountAccessEntity entity) {

        return new AivenAccountAccessResponse(

                entity.getId(),

                entity.getCredential().getId(),

                entity.getCredential().getName(),

                entity.getCredential().isEnabled(),

                entity.getAccount().getAccountId(),

                entity.getAccount().getAccountName(),

                entity.getAccessSource(),

                entity.getAccountMember(),

                entity.getAccountOwner(),

                entity.isAccessible(),

                entity.getLastSeenAt(),

                entity.getSyncedAt());
    }
}