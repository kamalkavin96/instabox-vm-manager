package com.kamalkavin96.backend.mongodb.atlas.project.mapper;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasProjectResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class AtlasProjectMapper {

        // ==================================================
        // UPDATE PROJECT ENTITY
        // ==================================================

        public void updateEntity(

                        AtlasProjectEntity entity,

                        AtlasProjectResponse response) {

                entity.setProjectId(
                                response.id());

                entity.setProjectName(
                                response.name());

                entity.setAtlasCreatedAt(response.created());

                entity.setMetadata(
                                createMetadata(response));

                entity.setResourceStatus(
                                AtlasResourceStatus.ACTIVE);

                entity.setSyncStatus(
                                AtlasSyncStatus.SYNCING);

                entity.setSyncError(null);

                entity.setSyncedAt(
                                Instant.now());
        }

        // ==================================================
        // CREATE PROJECT METADATA
        // ==================================================

        private Map<String, Object> createMetadata(
                        AtlasProjectResponse response) {

                Map<String, Object> metadata = new LinkedHashMap<>();

                putIfNotNull(

                                metadata,

                                "clusterCount",

                                response.clusterCount());

                putIfNotNull(

                                metadata,

                                "atlasOrganizationId",

                                response.orgId());

                return metadata;
        }

        // ==================================================
        // ADD NON-NULL METADATA
        // ==================================================

        private void putIfNotNull(

                        Map<String, Object> metadata,

                        String key,

                        Object value) {

                if (value != null) {

                        metadata.put(key, value);
                }
        }

        // ==================================================
        // CONVERT ENTITY TO RESPONSE
        // ==================================================

        public com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectResponse toResponse(
                        AtlasProjectEntity entity) {

                return new com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectResponse(

                                entity.getId(),

                                entity.getAccountId(),

                                entity.getOrganizationId(),

                                entity.getProjectId(),

                                entity.getProjectName(),

                                entity.getDescription(),

                                entity.getAtlasCreatedAt(),

                                entity.getMetadata(),

                                entity.getResourceStatus(),

                                entity.getSyncStatus(),

                                entity.getSyncError(),

                                entity.getSyncedAt(),

                                entity.getCreatedAt(),

                                entity.getUpdatedAt());
        }
}