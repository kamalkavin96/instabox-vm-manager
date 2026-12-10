package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AivenKafkaAclCreateRequest(

        @NotBlank
        @Size(max = 64)
        String username,

        @NotBlank
        @Size(max = 249)
        String topic,

        @NotBlank
        @Pattern(regexp = "read|write|readwrite|admin")
        String permission

) {
}