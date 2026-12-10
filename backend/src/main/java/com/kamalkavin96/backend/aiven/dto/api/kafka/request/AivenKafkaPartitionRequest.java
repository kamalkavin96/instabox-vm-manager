package com.kamalkavin96.backend.aiven.dto.api.kafka.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record AivenKafkaPartitionRequest(

        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{1,249}") String topicName,

        @NotNull @Valid AivenKafkaAuthenticationRequest authentication

) {

    @Override
    public String toString() {

        return "AivenKafkaPartitionRequest[REDACTED]";
    }
}