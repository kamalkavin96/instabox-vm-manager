package com.kamalkavin96.backend.oracle.dto.request.compute;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record OracleInstanceUpdateRequest(

        @Size(min = 1, max = 255)
        String displayName,

        String shape,
        @Positive
        Float ocpus,

        @Positive
        Float memoryInGBs,

        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags
    ) {}
