package com.kamalkavin96.backend.oracle.dto.request.compartment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record OracleCompartmentCreateRequest(

        @NotBlank
        String parentCompartmentId,

        @NotBlank
        @Size(max = 100)
        String name,

        @NotBlank
        @Size(max = 400)
        String description,

        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags
    ) {}
