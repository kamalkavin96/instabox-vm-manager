package com.kamalkavin96.backend.aiven.dto.api.credential.request;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record AivenCredentialCreateRequest(

        @NotBlank
        @Size(max = 100)
        String name,

        @NotBlank
        @Size(max = 8192)
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        String apiToken,

        @Size(max = 1000)
        String description,

        Instant expiresAt

) {

    @Override
    public String toString() {
        return "AivenCredentialCreateRequest[apiToken=REDACTED]";
    }
}