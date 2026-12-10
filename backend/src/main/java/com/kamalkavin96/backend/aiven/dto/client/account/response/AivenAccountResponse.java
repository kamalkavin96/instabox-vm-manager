package com.kamalkavin96.backend.aiven.dto.client.account.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenAccountResponse(

        AivenAccountDto account,

        String message,

        List<AivenErrorDto> errors

) {
}