package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;
import java.util.UUID;

public record AivenProjectResponse(

        UUID id,
        String projectId,
        String organizationId,
        String organizationName,
        String accountId,
        String billingGroupId,
        String parentId,
        Integer basePort,
        Object tags,
        Object techEmails,
        Object endOfLifeExtension,
        Instant syncedAt,
        Instant createdAt,
        Instant updatedAt
    ) {}
