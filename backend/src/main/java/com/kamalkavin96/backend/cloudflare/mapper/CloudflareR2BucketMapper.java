package com.kamalkavin96.backend.cloudflare.mapper;

import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponseDto;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareR2BucketEntity;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

public final class CloudflareR2BucketMapper {
    private CloudflareR2BucketMapper() {}

    public static CloudflareR2BucketEntity toEntity(
            String accountId,
            CloudflareR2BucketResponseDto dto,
            Map<String, Object> details
    ) {
        CloudflareR2BucketEntity entity = new CloudflareR2BucketEntity();
        entity.setAccountId(accountId);
        entity.setBucketName(dto.name());
        entity.setLocation(dto.location());
        entity.setJurisdiction(dto.jurisdiction());
        entity.setBucketCreatedAt(dto.creationDate());
        entity.setBucketDetails(details);
        entity.setSyncedAt(OffsetDateTime.now(ZoneOffset.UTC));
        return entity;
    }

    public static CloudflareR2BucketResponse toResponse(CloudflareR2BucketEntity entity) {
        return new CloudflareR2BucketResponse(
                entity.getId(),
                entity.getAccountId(),
                entity.getBucketName(),
                entity.getLocation(),
                entity.getJurisdiction(),
                entity.getBucketCreatedAt(),
                entity.getBucketDetails(),
                entity.getSyncedAt()
        );
    }

    public static List<CloudflareR2BucketResponse> toResponseList(List<CloudflareR2BucketEntity> entities) {
        return entities.stream().map(CloudflareR2BucketMapper::toResponse).toList();
    }
}
