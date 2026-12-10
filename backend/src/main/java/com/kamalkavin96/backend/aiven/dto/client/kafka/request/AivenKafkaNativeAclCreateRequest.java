package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AivenKafkaNativeAclCreateRequest(

        String principal,

        String host,

        @JsonProperty("resource_type")
        String resourceType,

        @JsonProperty("resource_name")
        String resourceName,

        @JsonProperty("pattern_type")
        String patternType,

        String operation,

        @JsonProperty("permission_type")
        String permissionType

) {
}