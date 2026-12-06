package com.kamalkavin96.backend.huggingface.dto.response.bucket;

import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceBucketResponseDto(

        @JsonProperty("_id")
        String internalId,

        @JsonProperty("id")
        String bucketId,

        String author,

        @JsonProperty("private")
        Boolean privateBucket,

        OffsetDateTime createdAt,

        OffsetDateTime updatedAt,

        Long size,

        Long totalFiles,

        String repoType,

        List<CdnRegion> cdnRegions

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CdnRegion(

            String provider,

            String region

    ) {}
}