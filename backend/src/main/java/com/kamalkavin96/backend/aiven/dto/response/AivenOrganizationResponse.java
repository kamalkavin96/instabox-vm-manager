package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;
import java.util.UUID;

public record AivenOrganizationResponse(

        UUID id,

        String organizationId,

        String organizationName,

        String accountId,

        String tier,

        Instant createTime,

        Instant updateTime,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {
}