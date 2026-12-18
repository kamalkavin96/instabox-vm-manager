package com.kamalkavin96.backend.cloudflare.dto.response.zone;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareZoneResponseDto(

        String id,
        String name,
        String status,
        String type,
        Boolean paused,
        @JsonProperty("development_mode")
        Long developmentMode,

        @JsonProperty("name_servers")
        List<String> nameServers,

        @JsonProperty("original_name_servers")
        List<String> originalNameServers,

        @JsonProperty("vanity_name_servers")
        List<String> vanityNameServers,

        @JsonProperty("original_registrar")
        String originalRegistrar,

        @JsonProperty("original_dnshost")
        String originalDnsHost,

        @JsonProperty("cname_suffix")
        String cnameSuffix,

        @JsonProperty("verification_key")
        String verificationKey,

        @JsonProperty("created_on")
        OffsetDateTime createdOn,

        @JsonProperty("modified_on")
        OffsetDateTime modifiedOn,

        @JsonProperty("activated_on")
        OffsetDateTime activatedOn,

        Account account,
        Owner owner,
        Plan plan,
        Map<String, Object> meta,
        List<String> permissions
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Account(

                String id,
                String name
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Owner(

                String id,
                String name,
                String type
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Plan(

                String id,
                String name,
                @JsonProperty("legacy_id")
                String legacyId,

                String currency,
                String frequency
            ) {}
}
