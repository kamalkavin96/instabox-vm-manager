package com.kamalkavin96.backend.cloudflare.dto.request.r2;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CloudflareR2BucketCreateRequest(
        @NotBlank
        @Size(max = 255)
        String bucketName,

        String location,

        String jurisdiction
) {}
