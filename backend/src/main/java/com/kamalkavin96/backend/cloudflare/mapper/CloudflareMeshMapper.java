package com.kamalkavin96.backend.cloudflare.mapper;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareMeshEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.mesh.CloudflareMeshResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.mesh.CloudflareMeshResponseDto;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

public final class CloudflareMeshMapper {

    private CloudflareMeshMapper() {
    }

    public static CloudflareMeshEntity toEntity(

            String accountId,

            CloudflareMeshResponseDto dto,

            Map<String, Object> details

    ) {

        CloudflareMeshEntity entity =
                new CloudflareMeshEntity();

        entity.setAccountId(accountId);
        entity.setNodeId(dto.id());
        entity.setName(dto.name());
        entity.setStatus(dto.status());
        entity.setTunnelType(dto.tunnelType());

        entity.setNodeCreatedAt(dto.createdAt());
        entity.setNodeDeletedAt(dto.deletedAt());

        entity.setConnectionsActiveAt(
                dto.connectionsActiveAt()
        );

        entity.setConnectionsInactiveAt(
                dto.connectionsInactiveAt()
        );

        entity.setNodeDetails(details);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public static CloudflareMeshResponse toResponse(
            CloudflareMeshEntity entity
    ) {

        return new CloudflareMeshResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getNodeId(),

                entity.getName(),

                entity.getStatus(),

                entity.getTunnelType(),

                entity.getNodeCreatedAt(),

                entity.getNodeDeletedAt(),

                entity.getConnectionsActiveAt(),

                entity.getConnectionsInactiveAt(),

                entity.getSyncedAt()

        );
    }

    public static List<CloudflareMeshResponse> toResponseList(
            List<CloudflareMeshEntity> entities
    ) {

        return entities.stream()
                .map(CloudflareMeshMapper::toResponse)
                .toList();
    }
}