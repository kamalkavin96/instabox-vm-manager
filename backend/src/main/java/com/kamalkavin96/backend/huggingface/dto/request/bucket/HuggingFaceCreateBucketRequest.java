package com.kamalkavin96.backend.huggingface.dto.request.bucket;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record HuggingFaceCreateBucketRequest(

        @NotBlank(message = "Bucket name is required")
        @Size(max = 96, message = "Bucket name is too long")
        @Pattern(
            regexp = "^[a-zA-Z0-9][a-zA-Z0-9._-]*$",
            message = "Invalid bucket name"
        )
        String bucketName,

        @JsonProperty("private")
        Boolean privateBucket,

        String region,
        @Size(max = 4, message = "Maximum four CDN regions allowed")
        List<@NotNull @Valid HuggingFaceBucketCdnRegion> cdn
    ) {
        public HuggingFaceCreateBucketRequest {
            if (privateBucket == null) {
                privateBucket = true;
            }
            if (region != null && region.isBlank()) {
                region = null;
            }
            if (cdn == null) {
                cdn = List.of();
            }
        }
}
