package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConnectionApiResponse(

        AivenKafkaConnectionDto service,

        String message,

        List<AivenErrorDto> errors

) {

    @Override
    public String toString() {

        return "AivenKafkaConnectionApiResponse[REDACTED]";
    }
}