package com.kamalkavin96.backend.gcp.dto.response.organization;

import java.time.OffsetDateTime;

public record GcpAccountResponse(

        Long id,
        String accountName,
        String clientEmail,
        String homeProjectId,
        String privateKeyId,
        boolean credentialsVerified,
        Integer organizationCount,
        OffsetDateTime verifiedAt,
        OffsetDateTime syncedAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
    ) {}
