package com.kamalkavin96.backend.oracle.dto.request.compartment;

import jakarta.validation.constraints.Size;

import java.util.Map;

public record OracleCompartmentUpdateRequest(

        @Size(min = 1, max = 100)
        String name,

        @Size(min = 1, max = 400)
        String description,

        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags
    ) {}
