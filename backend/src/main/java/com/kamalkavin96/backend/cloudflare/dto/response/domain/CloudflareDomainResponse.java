package com.kamalkavin96.backend.cloudflare.dto.response.domain;

import java.time.OffsetDateTime;

public record CloudflareDomainResponse(

        Long id,

        String accountId,

        String domainName,

        String status,

        Boolean autoRenew,

        Boolean locked,

        String privacyMode,

        OffsetDateTime domainCreatedAt,

        OffsetDateTime domainExpiresAt,

        OffsetDateTime syncedAt

) {
}