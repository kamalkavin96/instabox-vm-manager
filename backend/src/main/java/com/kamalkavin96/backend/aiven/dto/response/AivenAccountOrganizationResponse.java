package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;

public record AivenAccountOrganizationResponse(

        String organizationId,

        String organizationName,

        String accountId,

        String tier,

        Instant createTime,

        Instant updateTime,

        Instant syncedAt

) {
}