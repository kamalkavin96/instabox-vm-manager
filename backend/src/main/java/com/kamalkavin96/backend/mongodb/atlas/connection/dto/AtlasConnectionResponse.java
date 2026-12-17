package com.kamalkavin96.backend.mongodb.atlas.connection.dto;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;

import java.time.Instant;
import java.util.UUID;

public record AtlasConnectionResponse(

        UUID id,

        UUID accountId,
        UUID organizationId,
        UUID projectId,
        UUID clusterId,

        String connectionName,
        String description,

        AtlasConnectionType connectionType,
        AtlasDatabaseAuthType authType,

        boolean connectionStringConfigured,

        String username,

        boolean passwordConfigured,

        String host,
        Integer port,

        String databaseName,
        String authDatabase,
        String replicaSet,

        boolean tlsEnabled,
        boolean defaultConnection,

        AtlasConnectionStatus connectionStatus,

        String connectionError,

        Instant lastTestedAt,

        Instant createdAt,
        Instant updatedAt

) {
}