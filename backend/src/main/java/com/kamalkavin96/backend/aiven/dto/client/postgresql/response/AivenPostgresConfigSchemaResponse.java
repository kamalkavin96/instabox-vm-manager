package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresConfigSchemaResponse(

        String description,

        @JsonProperty("default_version")
        String defaultVersion,

        @JsonProperty("latest_available_version")
        String latestAvailableVersion,

        @JsonProperty("user_config_schema")
        JsonNode userConfigSchema,

        String message,

        List<AivenErrorDto> errors

) {
}