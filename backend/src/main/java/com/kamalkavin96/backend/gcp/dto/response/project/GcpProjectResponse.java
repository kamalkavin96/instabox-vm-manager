package com.kamalkavin96.backend.gcp.dto.response.project;

import java.time.OffsetDateTime;
import java.util.Map;

public record GcpProjectResponse(

        Long id,
        Long accountId,
        String projectNumber,
        String projectId,
        String resourceName,
        String displayName,
        String parent,
        String parentType,
        String parentId,
        String state,
        String etag,
        Map<String, String> labels,
        OffsetDateTime projectCreatedAt,
        OffsetDateTime projectUpdatedAt,
        OffsetDateTime projectDeletedAt,
        OffsetDateTime syncedAt
    ) {}
