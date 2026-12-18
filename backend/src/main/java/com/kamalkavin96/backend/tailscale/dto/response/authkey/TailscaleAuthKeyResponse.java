package com.kamalkavin96.backend.tailscale.dto.response.authkey;

import java.time.OffsetDateTime;
import java.util.List;

public record TailscaleAuthKeyResponse(

        Long id,
        Long accountId,
        String keyId,
        String description,
        Boolean reusable,
        Boolean ephemeral,
        Boolean preauthorized,
        List<String> tags,
        String status,
        OffsetDateTime keyCreatedAt,
        OffsetDateTime expiresAt,
        OffsetDateTime revokedAt,
        OffsetDateTime syncedAt
    ) {}
