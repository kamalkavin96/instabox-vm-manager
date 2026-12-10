package com.kamalkavin96.backend.aiven.dto.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenMessageResponse(

        String message,

        List<AivenErrorDto> errors

) {
}