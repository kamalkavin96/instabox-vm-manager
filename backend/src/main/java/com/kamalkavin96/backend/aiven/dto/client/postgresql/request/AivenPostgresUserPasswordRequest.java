package com.kamalkavin96.backend.aiven.dto.client.postgresql.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenPostgresUserPasswordRequest(

        @Size(min = 8, max = 256) @JsonProperty("new_password") String newPassword

) {

    @JsonProperty("operation")
    public String operation() {

        return "reset-credentials";
    }

    @Override
    public String toString() {

        return "AivenPostgresUserPasswordRequest[REDACTED]";
    }
}