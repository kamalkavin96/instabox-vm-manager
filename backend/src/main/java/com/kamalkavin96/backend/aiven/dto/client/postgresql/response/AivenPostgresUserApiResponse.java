package com.kamalkavin96.backend.aiven.dto.client.postgresql.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

public final class AivenPostgresUserApiResponse {

    private AivenPostgresUserApiResponse() {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Single(

            AivenPostgresUserDto user,

            String message,

            List<AivenErrorDto> errors

    ) {

        @Override
        public String toString() {

            return "Single[REDACTED]";
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ServiceDetails(

            ServiceUsers service,

            String message,

            List<AivenErrorDto> errors

    ) {

        @Override
        public String toString() {

            return "ServiceDetails[REDACTED]";
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ServiceUsers(

            List<AivenPostgresUserDto> users

    ) {
    }
}