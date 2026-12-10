package com.kamalkavin96.backend.aiven.dto.client.account.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

public final class AivenAuthenticationResponse {

    private AivenAuthenticationResponse() {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Single(

            @JsonProperty("authentication_method")
            AivenAuthenticationDto authenticationMethod,

            String message,

            List<AivenErrorDto> errors

    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Multiple(

            @JsonProperty("authentication_methods")
            List<AivenAuthenticationDto> authenticationMethods,

            String message,

            List<AivenErrorDto> errors

    ) {
    }
}