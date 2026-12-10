package com.kamalkavin96.backend.aiven.dto.client.service.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenServiceResponse(

        AivenServiceDto service,

        String message,

        List<AivenErrorDto> errors

) {
}