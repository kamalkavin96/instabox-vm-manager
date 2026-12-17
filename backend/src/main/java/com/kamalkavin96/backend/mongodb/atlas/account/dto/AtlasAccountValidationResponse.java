package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;

import java.time.Instant;
import java.util.UUID;

public record AtlasAccountValidationResponse(

        UUID accountId,

        boolean valid,

        AtlasAccountStatus status,

        String message,

        Instant checkedAt,

        Instant lastValidatedAt

) {
}