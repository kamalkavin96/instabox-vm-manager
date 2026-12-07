package com.kamalkavin96.backend.oracle.dto.request.objectstorage;

import jakarta.validation.constraints.Pattern;

import java.util.Map;

public record OracleBucketUpdateRequest(

        @Pattern(regexp = "Enabled|Suspended")
        String versioning,

        Boolean objectEventsEnabled,

        Map<String, String> metadata,

        Map<String, String> freeformTags,

        Map<String, Map<String, Object>> definedTags

) {
}