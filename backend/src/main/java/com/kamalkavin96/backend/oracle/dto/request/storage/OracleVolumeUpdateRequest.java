package com.kamalkavin96.backend.oracle.dto.request.storage;

import jakarta.validation.constraints.*;

import java.util.Map;

public record OracleVolumeUpdateRequest(

        @Size(min = 1, max = 255)
        String displayName,

        @Positive
        Long sizeInGBs,

        @Min(0)
        @Max(120)
        Long vpusPerGB,

        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags
    ) {}
