package com.kamalkavin96.backend.oracle.dto.response.compartment;

import java.time.OffsetDateTime;
import java.util.Map;

public record OracleCompartmentResponse(

        Long id,
        String tenancyId,
        String compartmentId,
        String parentCompartmentId,
        String name,
        String description,
        String lifecycleState,
        Boolean accessible,
        boolean rootCompartment,
        Map<String, String> freeformTags,
        Map<String, Map<String, Object>> definedTags,
        OffsetDateTime compartmentCreatedAt,
        OffsetDateTime syncedAt
    ) {}
