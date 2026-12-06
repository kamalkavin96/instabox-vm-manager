package com.kamalkavin96.backend.cloudflare.dto.response.tunnel;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareTunnelResponseDto(

        String id,

        String name,

        @JsonProperty("account_tag")
        String accountTag,

        @JsonProperty("config_src")
        String configSrc,

        @JsonProperty("remote_config")
        Boolean remoteConfig,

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