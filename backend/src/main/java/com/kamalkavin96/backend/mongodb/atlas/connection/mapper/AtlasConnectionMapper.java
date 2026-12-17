package com.kamalkavin96.backend.mongodb.atlas.connection.mapper;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasConnectionResponse;
import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;

import org.springframework.stereotype.Component;

@Component
public class AtlasConnectionMapper {

    public AtlasConnectionResponse toResponse(
            AtlasClusterConnectionEntity entity
    ) {

        return new AtlasConnectionResponse(

                entity.getId(),

                entity.getAccountId(),
                entity.getOrganizationId(),
                entity.getProjectId(),
                entity.getClusterId(),

                entity.getConnectionName(),
                entity.getDescription(),

                entity.getConnectionType(),
                entity.getAuthType(),

                entity.getConnectionString() != null,

                entity.getUsername(),

                entity.getPassword() != null,

                entity.getHost(),
                entity.getPort(),

                entity.getDatabaseName(),
                entity.getAuthDatabase(),
                entity.getReplicaSet(),

                entity.isTlsEnabled(),
                entity.isDefaultConnection(),

                entity.getConnectionStatus(),
                entity.getConnectionError(),

                entity.getLastTestedAt(),

                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}