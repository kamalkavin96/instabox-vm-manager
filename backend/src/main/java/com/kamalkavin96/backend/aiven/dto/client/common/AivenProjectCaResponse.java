package com.kamalkavin96.backend.aiven.dto.client.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenProjectCaResponse(

        String certificate,

        String message,

        List<AivenErrorDto> errors

) {

    @Override
    public String toString() {

        return "AivenProjectCaResponse";
    }
}