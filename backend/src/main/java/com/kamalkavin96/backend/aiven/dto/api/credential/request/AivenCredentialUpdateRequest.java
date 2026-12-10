package com.kamalkavin96.backend.aiven.dto.api.credential.request;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Size;

import java.time.Instant;

public record AivenCredentialUpdateRequest(

        @Size(min = 1, max = 100)
        String name,

        @Size(min = 1, max = 8192)
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        String apiToken,

        @Size(max = 1000)
        String description,

        Boolean enabled,

        Instant expiresAt

) {

    @Override
    public String toString() {
        return "AivenCredentialUpdateRequest[apiToken=REDACTED]";
    }
}