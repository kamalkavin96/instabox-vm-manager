package com.kamalkavin96.backend.cloudflare.mapper;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareDnsRecordEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.dns.CloudflareDnsRecordResponseDto;

public final class CloudflareDnsRecordMapper {

    private CloudflareDnsRecordMapper() {
    }

    public static CloudflareDnsRecordEntity toEntity(
            String accountId,
            String zoneId,
            String zoneName,
            CloudflareDnsRecordResponseDto record,
            Map<String, Object> recordDetails) {

        CloudflareDnsRecordEntity entity =
                new CloudflareDnsRecordEntity();

        entity.setAccountId(accountId);
        entity.setZoneId(zoneId);
        entity.setZoneName(zoneName);

        entity.setRecordId(record.id());
        entity.setName(record.name());
        entity.setType(record.type());
        entity.setContent(record.content());
        entity.setTtl(record.ttl());
        entity.setProxied(record.proxied());
        entity.setProxiable(record.proxiable());
        entity.setPriority(record.priority());
        entity.setComment(record.comment());
        entity.setTags(record.tags());
        entity.setData(record.data());
        entity.setSettings(record.settings());
        entity.setMetadata(record.meta());

        entity.setRecordDetails(recordDetails);

        entity.setRecordCreatedAt(record.createdOn());
        entity.setRecordUpdatedAt(record.modifiedOn());
        entity.setCommentModifiedAt(record.commentModifiedOn());
        entity.setTagsModifiedAt(record.tagsModifiedOn());

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }

    public static CloudflareDnsRecordResponse toResponse(
            CloudflareDnsRecordEntity entity) {

        return new CloudflareDnsRecordResponse(

                entity.getId(),
                entity.getAccountId(),
                entity.getZoneId(),
                entity.getZoneName(),
                entity.getRecordId(),
                entity.getName(),
                entity.getType(),
                entity.getContent(),
                entity.getTtl(),
                entity.getProxied(),
                entity.getProxiable(),
                entity.getPriority(),
                entity.getComment(),
                entity.getTags(),
                entity.getData(),
                entity.getSettings(),
                entity.getRecordCreatedAt(),
                entity.getRecordUpdatedAt(),
                entity.getSyncedAt()
        );
    }

    public static List<CloudflareDnsRecordResponse> toResponseList(
            List<CloudflareDnsRecordEntity> entities) {

        if (entities == null || entities.isEmpty()) {
            return List.of();
        }

        return entities.stream()
                .map(CloudflareDnsRecordMapper::toResponse)
                .toList();
    }
}