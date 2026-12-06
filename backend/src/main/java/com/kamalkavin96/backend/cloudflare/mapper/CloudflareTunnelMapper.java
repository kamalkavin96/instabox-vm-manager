package com.kamalkavin96.backend.cloudflare.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareTunnelEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponseDto;

public final class CloudflareTunnelMapper {

    private CloudflareTunnelMapper() {
    }

    public static CloudflareTunnelEntity toEntity(

            String accountId,

            CloudflareTunnelResponseDto tunnel,

            Map<String, Object> tunnelDetails

    ) {

        CloudflareTunnelEntity entity =
                new CloudflareTunnelEntity();

        entity.setAccountId(accountId);

        entity.setTunnelId(tunnel.id());

        entity.setName(tunnel.name());

        entity.setConfigSource(tunnel.configSrc());

        entity.setRemoteConfig(
                tunnel.configSrc() != null
                        ? "cloudflare".equals(tunnel.configSrc())
                        : tunnel.remoteConfig()
        );

        entity.setStatus(tunnel.status());

        entity.setTunnelType(tunnel.tunnelType());

        entity.setTunnelCreatedAt(tunnel.createdAt());

        entity.setTunnelDeletedAt(tunnel.deletedAt());

        entity.setConnectionsActiveAt(
                tunnel.connectionsActiveAt()
        );

        entity.setConnectionsInactiveAt(
                tunnel.connectionsInactiveAt()
        );

        entity.setTunnelDetails(tunnelDetails);

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public static CloudflareTunnelResponse toResponse(
            CloudflareTunnelEntity entity) {

        return new CloudflareTunnelResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getTunnelId(),

                entity.getName(),

                entity.getConfigSource(),

                entity.getRemoteConfig(),

                entity.getStatus(),

                entity.getTunnelType(),

                entity.getTunnelId() + ".cfargotunnel.com",

                entity.getTunnelCreatedAt(),

                entity.getTunnelDeletedAt(),

                entity.getConnectionsActiveAt(),

                entity.getConnectionsInactiveAt(),

                entity.getSyncedAt()
        );
    }

    public static List<CloudflareTunnelResponse> toResponseList(
            List<CloudflareTunnelEntity> entities) {

        if (entities == null || entities.isEmpty()) {
            return List.of();
        }

        return entities.stream()
                .map(CloudflareTunnelMapper::toResponse)
                .toList();
    }
}