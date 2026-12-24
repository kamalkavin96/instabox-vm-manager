package com.kamalkavin96.backend.huggingface.dto.response.bucket;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record HuggingFaceBucketResponse(

        Long id,
        String accountId,
        String internalId,
        String bucketId,
        String bucketName,
        String owner,
        String author,
        Boolean privateBucket,
        Long size,
        Long totalFiles,
        String repoType,
        List<Map<String, String>> cdnRegions,
        String bucketUrl,
        String bucketUri,
        OffsetDateTime bucketCreatedAt,
        OffsetDateTime bucketUpdatedAt,
        OffsetDateTime syncedAt,
        String managerAlias,
        String managerDescription
    ) {}
