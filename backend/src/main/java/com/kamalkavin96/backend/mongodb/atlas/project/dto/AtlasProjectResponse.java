package com.kamalkavin96.backend.mongodb.atlas.project.dto;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record AtlasProjectResponse(

        UUID id,

        UUID accountId,

        UUID organizationId,

        String projectId,

        String projectName,

        String description,

        Instant atlasCreatedAt,

        Map<String, Object> metadata,

        AtlasResourceStatus resourceStatus,

        AtlasSyncStatus syncStatus,

        String syncError,

        Instant syncedAt,

        Instant createdAt,

        Instant updatedAt

) {
}