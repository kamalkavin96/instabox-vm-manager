package com.kamalkavin96.backend.cloudflare.dto.response.tunnel;

import java.time.OffsetDateTime;

public record CloudflareTunnelResponse(

        Long id,

        String accountId,

        String tunnelId,

        String name,

        String configSource,

        Boolean remoteConfig,

        String status,

        String tunnelType,

        String tunnelDomain,

        OffsetDateTime tunnelCreatedAt,

        OffsetDateTime tunnelDeletedAt,

        OffsetDateTime connectionsActiveAt,

        OffsetDateTime connectionsInactiveAt,

        OffsetDateTime syncedAt

) {
}