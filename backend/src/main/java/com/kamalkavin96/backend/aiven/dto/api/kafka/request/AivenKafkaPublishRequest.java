package com.kamalkavin96.backend.aiven.dto.api.kafka.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.Map;

public record AivenKafkaPublishRequest(

        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{1,249}") String topicName,

        @PositiveOrZero Integer partition,

        String key,

        @NotNull String value,

        @Size(max = 20) Map<@NotBlank @Size(max = 256) String, @NotNull @Size(max = 4096) String> headers,

        @NotNull @Valid AivenKafkaAuthenticationRequest authentication

) {

    @Override
    public String toString() {

        return "AivenKafkaPublishRequest[REDACTED]";
    }
}