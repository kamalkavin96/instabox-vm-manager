package com.kamalkavin96.backend.cloudflare.dto.response.r2;

import java.time.OffsetDateTime;
import java.util.Map;

public record CloudflareR2BucketResponse(
        Long id,
        String accountId,
        String bucketName,
        String location,
        String jurisdiction,
        OffsetDateTime bucketCreatedAt,
        Map<String, Object> bucketDetails,
        OffsetDateTime syncedAt
) {}
