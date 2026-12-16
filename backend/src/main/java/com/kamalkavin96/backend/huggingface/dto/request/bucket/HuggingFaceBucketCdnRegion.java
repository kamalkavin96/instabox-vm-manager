package com.kamalkavin96.backend.huggingface.dto.request.bucket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record HuggingFaceBucketCdnRegion(

        @NotBlank
        @Pattern(
                regexp = "^(gcp|aws)$",
                message = "Unsupported CDN provider"
        )
        String provider,

        @NotBlank
        @Pattern(
                regexp = "^(us|eu)$",
                message = "Unsupported CDN region"
        )
        String region

) {
}