package com.kamalkavin96.backend.cloudflare.dto.response.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareDomainResponseDto(

        @JsonProperty("domain_name")
        String domainName,

        String status,
        @JsonProperty("auto_renew")
        Boolean autoRenew,

        Boolean locked,
        @JsonProperty("privacy_mode")
        String privacyMode,

        @JsonProperty("created_at")
        OffsetDateTime createdAt,

        @JsonProperty("expires_at")
        OffsetDateTime expiresAt
    ) {}
