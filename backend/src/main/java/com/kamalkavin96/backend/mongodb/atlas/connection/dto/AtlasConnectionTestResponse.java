package com.kamalkavin96.backend.mongodb.atlas.connection.dto;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;

import java.time.Instant;
import java.util.UUID;

public record AtlasConnectionTestResponse(

        UUID connectionId,

        UUID clusterId,

        String connectionName,

        boolean success,

        AtlasConnectionStatus status,

        String message,

        Long latencyMs,

        long durationMs,

        String serverVersion,

        Instant testedAt

) {
}