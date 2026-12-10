package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotNull;

import tools.jackson.databind.JsonNode;

public record AivenKafkaConfigUpdateRequest(

        @NotNull
        @JsonProperty("user_config")
        JsonNode userConfig

) {

    @Override
    public String toString() {

        return "AivenKafkaConfigUpdateRequest[REDACTED]";
    }
}