package com.kamalkavin96.backend.cloudflare.dto.response.worker;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareWorkerResponseDto(

        String id,

        String name,

        @JsonProperty("created_on")
        OffsetDateTime createdOn,

        @JsonProperty("updated_on")
        OffsetDateTime updatedOn,

        @JsonProperty("deployed_on")
        OffsetDateTime deployedOn,

        Boolean logpush,

        List<String> tags,

        Map<String, Object> observability,

        Map<String, Object> subdomain,

        @JsonProperty("tail_consumers")
        List<Map<String, Object>> tailConsumers

) {
}