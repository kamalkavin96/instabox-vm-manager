package com.kamalkavin96.backend.mongodb.atlas.organization.mapper;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AtlasOrganizationMapper {

        // ==================================================
        // UPDATE ORGANIZATION ENTITY
        // ==================================================

        public void updateEntity(

                        AtlasOrganizationEntity entity,

                        AtlasOrganizationResponse response) {

                entity.setOrganizationId(
                                response.id());

                entity.setOrganizationName(
                                response.name());

                entity.setResourceStatus(
                                AtlasResourceStatus.ACTIVE);

                entity.setSyncStatus(
                                AtlasSyncStatus.SYNCING);

                entity.setSyncError(null);

                entity.setSyncedAt(
                                Instant.now());
        }

        // ==================================================
        // CONVERT ENTITY TO RESPONSE
        // ==================================================

        public com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationResponse toResponse(
                        AtlasOrganizationEntity entity) {

                return new com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationResponse(

                                entity.getId(),

                                entity.getAccountId(),

                                entity.getOrganizationId(),

                                entity.getOrganizationName(),

                                entity.getDescription(),

                                entity.getMetadata(),

                                entity.getResourceStatus(),

                                entity.getSyncStatus(),

                                entity.getSyncError(),

                                entity.getSyncedAt(),

                                entity.getCreatedAt(),

                                entity.getUpdatedAt());
        }
}