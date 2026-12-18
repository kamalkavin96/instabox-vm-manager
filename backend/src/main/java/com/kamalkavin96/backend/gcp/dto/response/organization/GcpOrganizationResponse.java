package com.kamalkavin96.backend.gcp.dto.response.organization;

import java.time.OffsetDateTime;

public record GcpOrganizationResponse(

        Long id,
        Long accountId,
        String organizationId,
        String resourceName,
        String displayName,
        String state,
        String directoryCustomerId,
        String etag,
        OffsetDateTime organizationCreatedAt,
        OffsetDateTime organizationUpdatedAt,
        OffsetDateTime organizationDeletedAt,
        OffsetDateTime syncedAt
    ) {}
