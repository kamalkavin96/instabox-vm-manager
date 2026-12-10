package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConfigDto(

        @JsonProperty("service_name")
        String serviceName,

        @JsonProperty("service_type")
        String serviceType,

        @JsonProperty("service_version")
        String serviceVersion,

        String project,

        String plan,

        String state,

        @JsonProperty("user_config")
        JsonNode userConfig

) {

    @Override
    public String toString() {

        return "AivenKafkaConfigDto[REDACTED]";
    }
}