package com.kamalkavin96.backend.oracle.dto.request.objectstorage;

import jakarta.validation.constraints.*;

import java.util.Map;

public record OracleBucketCreateRequest(

        @NotBlank
        String compartmentId,

        @NotBlank
        String region,

        @NotBlank
        @Size(max = 256)
        @Pattern(regexp = "[a-zA-Z0-9._-]+")
        String bucketName,

        @Pattern(regexp = "Standard|Archive")
        String storageTier,

        Boolean versioningEnabled,

        Boolean objectEventsEnabled,

        String kmsKeyId,

        Map<String, String> metadata,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags

) {
}