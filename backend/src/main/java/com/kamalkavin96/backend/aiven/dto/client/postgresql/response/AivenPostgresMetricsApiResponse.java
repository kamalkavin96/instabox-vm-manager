package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresMetricsApiResponse(

        JsonNode metrics,

        String message,

        List<AivenErrorDto> errors

) {

    @Override
    public String toString() {

        return "AivenPostgresMetricsApiResponse";
    }
}