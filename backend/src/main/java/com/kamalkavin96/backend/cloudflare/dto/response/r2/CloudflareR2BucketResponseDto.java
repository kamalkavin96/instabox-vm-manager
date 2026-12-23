package com.kamalkavin96.backend.cloudflare.dto.response.r2;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareR2BucketResponseDto(
        @JsonProperty("name")
        String name,

        @JsonProperty("creation_date")
        OffsetDateTime creationDate,

        @JsonProperty("location")
        String location,

        @JsonProperty("jurisdiction")
        String jurisdiction
) {}
