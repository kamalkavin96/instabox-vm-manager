package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenPostgresDatabaseListResponse(

        List<AivenPostgresDatabaseDto> databases,

        String message,

        List<AivenErrorDto> errors,

        String next

) {
}