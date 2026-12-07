package com.kamalkavin96.backend.tailscale.dto.response;

import java.time.OffsetDateTime;

import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;

public record TailscaleAccountResponse(

        Long id,

        String accountName,

        String tailnet,

        TailscaleAuthenticationType authenticationType,

        boolean credentialsVerified,

        Integer deviceCount,

        OffsetDateTime verifiedAt,

        OffsetDateTime tokenExpiresAt,

        OffsetDateTime syncedAt,

        OffsetDateTime createdAt,

        OffsetDateTime updatedAt

) {
}