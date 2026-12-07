package com.kamalkavin96.backend.cloudflare.dto.response.mesh;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareMeshResponseDto(

        String id,

        @JsonProperty("account_tag")
        String accountTag,

        String name,

        String status,

        @JsonProperty("tun_type")
        String tunnelType,

        @JsonProperty("created_at")
        OffsetDateTime createdAt,

        @JsonProperty("deleted_at")
        OffsetDateTime deletedAt,

        @JsonProperty("conns_active_at")
        OffsetDateTime connectionsActiveAt,

        @JsonProperty("conns_inactive_at")
        OffsetDateTime connectionsInactiveAt

) {
}