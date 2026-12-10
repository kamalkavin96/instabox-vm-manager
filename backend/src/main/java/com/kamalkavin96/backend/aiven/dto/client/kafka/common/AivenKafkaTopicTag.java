package com.kamalkavin96.backend.aiven.dto.client.kafka.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaTopicTag(

        @NotBlank
        String key,

        @NotNull
        String value

) {
}