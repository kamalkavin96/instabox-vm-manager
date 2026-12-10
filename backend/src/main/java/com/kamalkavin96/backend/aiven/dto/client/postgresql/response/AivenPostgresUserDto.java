package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresUserDto(

        String username,

        String type,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password,

        @JsonProperty("password_encryption_type") String passwordEncryptionType,

        @JsonProperty("password_updated_time") Instant passwordUpdatedTime,

        @JsonProperty("access_control") AccessControl accessControl

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AccessControl(

            @JsonProperty("pg_allow_replication") Boolean pgAllowReplication

    ) {
    }

    @Override
    public String toString() {

        return "AivenPostgresUserDto[username=" +
                username + ", password=REDACTED]";
    }
}