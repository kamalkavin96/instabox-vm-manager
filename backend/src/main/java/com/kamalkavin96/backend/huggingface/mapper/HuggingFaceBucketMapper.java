package com.kamalkavin96.backend.huggingface.mapper;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponse;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;

public final class HuggingFaceBucketMapper {

    private HuggingFaceBucketMapper() {
    }

    public static HuggingFaceBucketEntity toEntity(
            String accountId,
            HuggingFaceBucketResponseDto bucket,
            Map<String, Object> bucketDetails) {

        HuggingFaceBucketEntity entity =
                new HuggingFaceBucketEntity();

        String[] parts = bucket.bucketId().split("/", 2);

        entity.setAccountId(accountId);

        entity.setInternalId(bucket.internalId());

        entity.setBucketId(bucket.bucketId());

        entity.setOwner(parts[0]);

        entity.setBucketName(parts[1]);

        entity.setAuthor(bucket.author());

        entity.setPrivateBucket(bucket.privateBucket());

        entity.setSize(bucket.size());

        entity.setTotalFiles(bucket.totalFiles());

        entity.setRepoType(bucket.repoType());

        entity.setCdnRegions(
                toCdnRegions(bucket.cdnRegions())
        );

        entity.setBucketDetails(bucketDetails);

        entity.setBucketCreatedAt(bucket.createdAt());

        entity.setBucketUpdatedAt(bucket.updatedAt());

        entity.setSyncedAt(OffsetDateTime.now());

        return entity;
    }

    private static List<Map<String, String>> toCdnRegions(
            List<HuggingFaceBucketResponseDto.CdnRegion> regions) {

        if (regions == null) {
            return null;
        }

        return regions.stream()
                .map(region -> {

                    Map<String, String> map =
                            new HashMap<>();

                    map.put("provider", region.provider());

                    map.put("region", region.region());

                    return map;
                })
                .toList();
    }

    public static HuggingFaceBucketResponse toResponse(
            HuggingFaceBucketEntity entity) {

        return new HuggingFaceBucketResponse(

                entity.getId(),

                entity.getAccountId(),

                entity.getInternalId(),

                entity.getBucketId(),

                entity.getBucketName(),

                entity.getOwner(),

                entity.getAuthor(),

                entity.getPrivateBucket(),

                entity.getSize(),

                entity.getTotalFiles(),

                entity.getRepoType(),

                entity.getCdnRegions(),

                "https://huggingface.co/buckets/"
                        + entity.getBucketId(),

                "hf://buckets/"
                        + entity.getBucketId(),

                entity.getBucketCreatedAt(),

                entity.getBucketUpdatedAt(),

                entity.getSyncedAt()
        );
    }

    public static List<HuggingFaceBucketResponse> toResponseList(
            List<HuggingFaceBucketEntity> entities) {

        if (entities == null || entities.isEmpty()) {

            return List.of();
        }

        return entities.stream()
                .map(HuggingFaceBucketMapper::toResponse)
                .toList();
    }
}