package com.kamalkavin96.backend.huggingface.dto.request.bucket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record HuggingFaceRenameBucketRequest(

        @NotBlank(message = "New bucket name is required")

        @Size(
                max = 96,
                message = "Bucket name is too long"
        )

        @Pattern(
                regexp = "^[a-zA-Z0-9][a-zA-Z0-9._-]*$",
                message = "Invalid bucket name"
        )

        String newBucketName

) {
}