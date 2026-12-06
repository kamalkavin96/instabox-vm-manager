package com.kamalkavin96.backend.cloudflare.dto.response.account;

import java.time.OffsetDateTime;

public record CloudflareAccountResponse(

        Long id,

        String accountId,

        String name,

        String type,

        Boolean enforceTwoFactor,

        Boolean apiAccessEnabled,

        Boolean useAccountCustomNsByDefault,

        String defaultNameservers,

        String accessApprovalExpiry,

        String abuseContactEmail,

        OffsetDateTime accountCreatedAt,

        OffsetDateTime registeredAt,

        OffsetDateTime syncedAt

) {
}