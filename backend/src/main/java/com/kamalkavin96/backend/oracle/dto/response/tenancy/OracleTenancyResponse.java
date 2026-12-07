package com.kamalkavin96.backend.oracle.dto.response.tenancy;

import java.time.OffsetDateTime;

public record OracleTenancyResponse(

        Long id,

        String accountName,

        String tenancyId,

        String tenancyName,

        String description,

        String userId,

        String fingerprint,

        String region,

        String homeRegionKey,

        String homeRegionName,

        Boolean credentialsVerified,

        OffsetDateTime verifiedAt,

        OffsetDateTime registeredAt,

        OffsetDateTime updatedAt,

        OffsetDateTime syncedAt

) {
}