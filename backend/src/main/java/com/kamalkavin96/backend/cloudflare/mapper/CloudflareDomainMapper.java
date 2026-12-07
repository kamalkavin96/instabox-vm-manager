package com.kamalkavin96.backend.cloudflare.mapper;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareDomainEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.domain.CloudflareDomainResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.domain.CloudflareDomainResponseDto;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

public final class CloudflareDomainMapper {

    private CloudflareDomainMapper() {
    }

    public static CloudflareDomainEntity toEntity(

            String accountId,
            CloudflareDomainResponseDto dto,
            Map<String, Object> details

    ) {

        CloudflareDomainEntity entity =
                new CloudflareDomainEntity();

        entity.setAccountId(accountId);
        entity.setDomainName(dto.domainName());
        entity.setStatus(dto.status());
        entity.setAutoRenew(dto.autoRenew());
        entity.setLocked(dto.locked());
        entity.setPrivacyMode(dto.privacyMode());
        entity.setDomainCreatedAt(dto.createdAt());
        entity.setDomainExpiresAt(dto.expiresAt());
        entity.setDomainDetails(details);
        entity.setSyncedAt(OffsetDateTime.now(ZoneOffset.UTC));

        return entity;
    }

    public static CloudflareDomainResponse toResponse(
            CloudflareDomainEntity entity
    ) {

        return new CloudflareDomainResponse(

                entity.getId(),
                entity.getAccountId(),
                entity.getDomainName(),
                entity.getStatus(),
                entity.getAutoRenew(),
                entity.getLocked(),
                entity.getPrivacyMode(),
                entity.getDomainCreatedAt(),
                entity.getDomainExpiresAt(),
                entity.getSyncedAt()

        );
    }

    public static List<CloudflareDomainResponse> toResponseList(
            List<CloudflareDomainEntity> entities
    ) {

        return entities.stream()
                .map(CloudflareDomainMapper::toResponse)
                .toList();
    }
}