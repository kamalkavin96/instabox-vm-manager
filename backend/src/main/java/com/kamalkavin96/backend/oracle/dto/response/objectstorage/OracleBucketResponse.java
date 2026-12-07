package com.kamalkavin96.backend.oracle.dto.response.objectstorage;

import java.time.OffsetDateTime;
import java.util.Map;

public record OracleBucketResponse(

        Long id,

        String tenancyId,

        String compartmentId,

        String namespaceName,

        String bucketName,

        String region,

        String bucketId,

        String storageTier,

        String publicAccessType,

        String versioning,

        Boolean objectEventsEnabled,

        Boolean replicationEnabled,

        Boolean readOnly,

        Long approximateCount,

        Long approximateSize,

        String kmsKeyId,

        Map<String, String> metadata,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags,

        OffsetDateTime bucketCreatedAt,

        OffsetDateTime syncedAt

) {
}