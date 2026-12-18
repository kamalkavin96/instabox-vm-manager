package com.kamalkavin96.backend.huggingface.dto.response.space;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceSpaceResponseDto(

        @JsonProperty("_id")
        String internalId,

        @JsonProperty("id")
        String spaceId,

        String author,
        String sha,
        String sdk,
        @JsonProperty("private")
        Boolean privateSpace,

        String visibility,
        Boolean disabled,
        Long likes,
        Long trendingScore,
        Long usedStorage,
        String host,
        String subdomain,
        List<String> tags,
        List<String> models,
        List<String> datasets,
        OffsetDateTime createdAt,
        OffsetDateTime lastModified,
        HuggingFaceSpaceRuntimeResponseDto runtime,
        CardData cardData,
        List<Sibling> siblings,
        JsonNode resourceGroup
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record CardData(

                String title,
                String emoji,
                String colorFrom,
                String colorTo,
                String sdk,
                @JsonProperty("sdk_version")
                String sdkVersion,

                @JsonProperty("app_file")
                String appFile,

                @JsonProperty("app_port")
                Integer appPort,

                @JsonProperty("short_description")
                String shortDescription,

                Boolean pinned,
                String license
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Sibling(

                String rfilename,
                Long size,
                String blobId,
                Lfs lfs
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Lfs(

                String oid,
                Long size,
                Long pointerSize
            ) {}
}
