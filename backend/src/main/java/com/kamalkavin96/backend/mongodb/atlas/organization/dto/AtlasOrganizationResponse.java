package com.kamalkavin96.backend.mongodb.atlas.organization.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record AtlasOrganizationResponse(

        UUID id,

        UUID accountId,

        String organizationId,

        String organizationName,

        String description,

        Map<String, Object> metadata,

        AtlasResourceStatus resourceStatus,

        AtlasSyncStatus syncStatus,

        String syncError,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {
}