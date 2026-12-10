package com.kamalkavin96.backend.aiven.dto.api.kafka.request;

import com.kamalkavin96.backend.aiven.enums.AivenKafkaOffsetMode;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record AivenKafkaBrowseRequest(

        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{1,249}") String topicName,

        @NotNull @PositiveOrZero Integer partition,

        @NotNull AivenKafkaOffsetMode offsetMode,

        @PositiveOrZero Long offset,

        @Min(1) @Max(1000) Integer limit,

        @NotNull @Valid AivenKafkaAuthenticationRequest authentication

) {

    @Override
    public String toString() {

        return "AivenKafkaBrowseRequest[REDACTED]";
    }
}