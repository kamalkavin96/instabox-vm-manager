package com.kamalkavin96.backend.aiven.dto.api.kafka.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AivenKafkaNativeAclRequest(

        @NotBlank
        @Size(max = 256)
        String principal,

        @Size(max = 256)
        String host,

        @NotBlank
        String resourceType,

        @NotBlank
        @Size(max = 256)
        String resourceName,

        @NotBlank
        String patternType,

        @NotBlank
        String operation,

        @NotBlank
        String permissionType

) {
}