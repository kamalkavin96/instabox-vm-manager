package com.kamalkavin96.backend.oracle.dto.response.storage;

import com.kamalkavin96.backend.oracle.enums.OracleStorageType;

import java.time.OffsetDateTime;
import java.util.Map;

public record OracleStorageResponse(

        Long id,

        String tenancyId,

        String compartmentId,

        String resourceId,

        OracleStorageType resourceType,

        String region,

        String availabilityDomain,

        String displayName,

        String lifecycleState,

        Long sizeInGBs,

        Long vpusPerGB,

        String sourceResourceId,

        String volumeGroupId,

        String kmsKeyId,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags,

        Map<String, Object> resourceDetails,

        OffsetDateTime resourceCreatedAt,

        OffsetDateTime syncedAt

) {
}