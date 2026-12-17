package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import java.time.Instant;
import java.util.UUID;

public record AtlasAccountResponse(

        UUID id,

        String accountName,

        String description,

        AtlasAuthType authType,

        String publicKey,

        String clientId,

        boolean privateKeyConfigured,

        boolean clientSecretConfigured,

        boolean enabled,

        AtlasAccountStatus status,

        AtlasSyncStatus syncStatus,

        String syncError,

        Instant lastValidatedAt,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {
}