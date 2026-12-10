package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaNativeAclDto(

        String id,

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