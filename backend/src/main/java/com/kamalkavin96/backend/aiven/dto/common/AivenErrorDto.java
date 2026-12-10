package com.kamalkavin96.backend.aiven.dto.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenErrorDto(

        Integer status,

        String message,

        @JsonProperty("error_code")
        String errorCode,

        @JsonProperty("more_info")
        String moreInfo,

        JsonNode metadata

) {
}