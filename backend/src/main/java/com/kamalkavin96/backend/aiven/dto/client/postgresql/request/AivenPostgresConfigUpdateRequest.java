package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotNull;

import tools.jackson.databind.JsonNode;

public record AivenPostgresConfigUpdateRequest(

        @NotNull
        @JsonProperty("user_config")
        JsonNode userConfig

) {

    @Override
    public String toString() {

        return "AivenPostgresConfigUpdateRequest[REDACTED]";
    }
}