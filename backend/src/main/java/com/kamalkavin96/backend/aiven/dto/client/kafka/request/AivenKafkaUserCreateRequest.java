package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AivenKafkaUserCreateRequest(

        @NotBlank
        @Size(max = 64)
        String username

) {
}