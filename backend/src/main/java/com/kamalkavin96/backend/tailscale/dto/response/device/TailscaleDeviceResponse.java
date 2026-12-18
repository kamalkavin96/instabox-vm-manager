package com.kamalkavin96.backend.tailscale.dto.response.device;

import java.time.OffsetDateTime;
import java.util.List;

public record TailscaleDeviceResponse(

        Long id,
        Long accountId,
        String deviceId,
        String nodeId,
        String name,
        String hostname,
        String user,
        String os,
        String clientVersion,
        String ipv4,
        String ipv6,
        Boolean authorized,
        Boolean keyExpiryDisabled,
        Boolean updateAvailable,
        Boolean isExternal,
        Boolean blocksIncomingConnections,
        List<String> addresses,
        List<String> tags,
        List<String> advertisedRoutes,
        List<String> enabledRoutes,
        OffsetDateTime deviceCreatedAt,
        OffsetDateTime lastSeen,
        OffsetDateTime expiresAt,
        OffsetDateTime syncedAt
    ) {}
