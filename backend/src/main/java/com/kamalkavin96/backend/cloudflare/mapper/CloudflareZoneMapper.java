package com.kamalkavin96.backend.cloudflare.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareZoneEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.zone.CloudflareZoneResponseDto;

public final class CloudflareZoneMapper {

    private CloudflareZoneMapper() {
    }

    public static CloudflareZoneEntity toEntity(
            String accountId,
            CloudflareZoneResponseDto zone,
            Map<String, Object> zoneDetails) {

        CloudflareZoneEntity entity =
                new CloudflareZoneEntity();

        entity.setAccountId(accountId);

        entity.setZoneId(zone.id());

        entity.setName(zone.name());

        entity.setStatus(zone.status());

        entity.setType(zone.type());

        entity.setPaused(zone.paused());

        entity.setDevelopmentMode(zone.developmentMode());

        entity.setNameServers(zone.nameServers());

        entity.setOriginalNameServers(
                zone.originalNameServers()
        );

        entity.setVanityNameServers(
                zone.vanityNameServers()
        );

        entity.setOriginalRegistrar(
                zone.originalRegistrar()
        );

        entity.setOriginalDnsHost(
                zone.originalDnsHost()
        );

        entity.setCnameSuffix(zone.cnameSuffix());

        entity.setZoneMetadata(zone.meta());

        entity.setZoneDetails(zoneDetails);

        entity.setZoneCreatedAt(zone.createdOn());

        entity.setZoneUpdatedAt(zone.modifiedOn());

        entity.setZoneActivatedAt(zone.activatedOn());

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        if (zone.account() != null) {

            entity.setAccountName(
                    zone.account().name()
            );
        }

        if (zone.owner() != null) {

            entity.setOwnerId(zone.owner().id());

            entity.setOwnerName(zone.owner().name());

            entity.setOwnerType(zone.owner().type());
        }

        if (zone.plan() != null) {

            entity.setPlanId(zone.plan().id());

            entity.setPlanName(zone.plan().name());

            entity.setPlanLegacyId(
                    zone.plan().legacyId()
            );
        }

        return entity;
    }

    public static CloudflareZoneResponse toResponse(
            CloudflareZoneEntity entity) {

        return new CloudflareZoneResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getAccountName(),

                entity.getZoneId(),

                entity.getName(),

                entity.getStatus(),

                entity.getType(),

                entity.getPaused(),

                entity.getDevelopmentMode(),

                entity.getNameServers(),

                entity.getOriginalNameServers(),

                entity.getVanityNameServers(),

                entity.getOriginalRegistrar(),

                entity.getOriginalDnsHost(),

                entity.getPlanId(),

                entity.getPlanName(),

                entity.getPlanLegacyId(),

                entity.getZoneCreatedAt(),

                entity.getZoneUpdatedAt(),

                entity.getZoneActivatedAt(),

                entity.getSyncedAt()
        );
    }

    public static List<CloudflareZoneResponse> toResponseList(
            List<CloudflareZoneEntity> entities) {

        if (entities == null || entities.isEmpty()) {

            return List.of();
        }

        return entities.stream()

                .map(CloudflareZoneMapper::toResponse)

                .toList();
    }
}