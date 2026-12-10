package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

public final class AivenKafkaUserApiResponse {

    private AivenKafkaUserApiResponse() {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Single(

            AivenKafkaUserDto user,

            String message,

            List<AivenErrorDto> errors

    ) {

        @Override
        public String toString() {

            return "KafkaUserResponse[REDACTED]";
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

            return "KafkaServiceUsersResponse[REDACTED]";
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ServiceUsers(

            @JsonProperty("service_name") String serviceName,

            @JsonProperty("service_type") String serviceType,

            String project,

            List<AivenKafkaUserDto> users

    ) {
    }
}