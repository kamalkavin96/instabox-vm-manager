package com.kamalkavin96.backend.oracle.dto.request.storage;

import jakarta.validation.constraints.*;

public record OracleVolumeRestoreRequest(

        @NotBlank
        String compartmentId,

        @NotBlank
        String availabilityDomain,

        @NotBlank
        String displayName,

        @Positive
        Long sizeInGBs,

        @Min(0)
        @Max(120)
        Long vpusPerGB
    ) {}
