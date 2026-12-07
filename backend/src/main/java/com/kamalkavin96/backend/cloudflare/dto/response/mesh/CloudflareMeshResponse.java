package com.kamalkavin96.backend.cloudflare.dto.response.mesh;

import java.time.OffsetDateTime;

public record CloudflareMeshResponse(

        Long id,

        String accountId,

        String nodeId,

        String name,

        String status,

        String tunnelType,

        OffsetDateTime nodeCreatedAt,

        OffsetDateTime nodeDeletedAt,

        OffsetDateTime connectionsActiveAt,

        OffsetDateTime connectionsInactiveAt,

        OffsetDateTime syncedAt

) {
}