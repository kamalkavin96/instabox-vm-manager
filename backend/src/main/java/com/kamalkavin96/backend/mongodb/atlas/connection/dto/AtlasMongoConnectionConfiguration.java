package com.kamalkavin96.backend.mongodb.atlas.connection.dto;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

import java.util.UUID;

public record AtlasMongoConnectionConfiguration(

        UUID connectionId,
        UUID accountId,
        UUID organizationId,
        UUID projectId,
        UUID clusterId,
        String connectionName,
        AtlasConnectionType connectionType,
        AtlasDatabaseAuthType authType,
        String connectionString,
        String username,
        String password,
        String host,
        Integer port,
        String databaseName,
        String authDatabase,
        String replicaSet,
        boolean tlsEnabled
    ) {
        @Override
        public String toString() {
            return "AtlasMongoConnectionConfiguration["
                    + "connectionId="
                    + connectionId
                    + ", connectionType="
                    + connectionType
                    + ", authType="
                    + authType
                    + ", credentials=REDACTED]";
        }
}
