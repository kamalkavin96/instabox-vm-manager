package com.kamalkavin96.backend.mongodb.atlas.account.mapper;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasAccountResponse;
import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;

import org.springframework.stereotype.Component;

@Component
public class AtlasAccountMapper {

    // ==================================================
    // CONVERT ENTITY TO SAFE RESPONSE
    // ==================================================

    public AtlasAccountResponse toResponse(
            AtlasAccountEntity entity) {

        return new AtlasAccountResponse(

                entity.getId(),

                entity.getAccountName(),

                entity.getDescription(),

                entity.getAuthType(),

                entity.getPublicKey(),

                entity.getClientId(),

                hasValue(entity.getPrivateKey()),

                hasValue(entity.getClientSecret()),

                entity.isEnabled(),

                entity.getStatus(),

                entity.getSyncStatus(),

                entity.getSyncError(),

                entity.getLastValidatedAt(),

                entity.getSyncedAt(),

                entity.getCreatedAt(),

                entity.getUpdatedAt());
    }

    // ==================================================
    // CHECK CONFIGURED CREDENTIAL
    // ==================================================

    private boolean hasValue(String value) {

        return value != null && !value.isBlank();
    }
}