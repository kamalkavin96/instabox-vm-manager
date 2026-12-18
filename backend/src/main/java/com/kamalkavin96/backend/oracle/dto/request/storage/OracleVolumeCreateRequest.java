package com.kamalkavin96.backend.oracle.dto.request.storage;

import jakarta.validation.constraints.*;

import java.util.Map;

public record OracleVolumeCreateRequest(

        @NotBlank
        String compartmentId,

        @NotBlank
        String region,

        @NotBlank
        String availabilityDomain,

        @NotBlank
        @Size(max = 255)
        String displayName,

        @NotNull
        @Positive
        Long sizeInGBs,

        @Min(0)
        @Max(120)
        Long vpusPerGB,

        String kmsKeyId,
        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags
    ) {}
