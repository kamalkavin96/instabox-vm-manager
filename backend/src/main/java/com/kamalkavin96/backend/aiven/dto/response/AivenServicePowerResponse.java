package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;

public record AivenServicePowerResponse(

        String organizationId,
        String projectId,
        String serviceName,

        String state,
        Boolean requestedPowered,

        boolean commandSubmitted,
        boolean completed,
        boolean localStateUpdated,

        Boolean terminationProtection,
        Instant observedAt,

        String message

) {}