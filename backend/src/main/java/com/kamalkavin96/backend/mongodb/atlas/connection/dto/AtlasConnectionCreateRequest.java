package com.kamalkavin96.backend.mongodb.atlas.connection.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

import jakarta.validation.constraints.*;

public record AtlasConnectionCreateRequest(

        @NotBlank
        @Size(max = 150)
        String connectionName,

        @Size(max = 2000)
        String description,

        @NotNull
        AtlasConnectionType connectionType,

        @NotNull
        AtlasDatabaseAuthType authType,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @Size(max = 8192)
        String connectionString,

        @Size(max = 255)
        String username,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @Size(max = 4096)
        String password,

        @Size(max = 255)
        String host,

        @Min(1)
        @Max(65535)
        Integer port,

        @Size(max = 255)
        String databaseName,

        @Size(max = 255)
        String authDatabase,

        @Size(max = 255)
        String replicaSet,

        Boolean tlsEnabled,
        Boolean defaultConnection
    ) {
        @Override
        public String toString() {
            return "AtlasConnectionCreateRequest[REDACTED]";
        }
}
