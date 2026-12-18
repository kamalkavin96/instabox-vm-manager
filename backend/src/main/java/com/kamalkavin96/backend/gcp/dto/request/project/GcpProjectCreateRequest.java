package com.kamalkavin96.backend.gcp.dto.request.project;

import jakarta.validation.constraints.*;

import java.util.Map;

public record GcpProjectCreateRequest(

        @NotBlank
        @Pattern(
            regexp = "^[a-z][a-z0-9-]{4,28}[a-z0-9]$",
            message = "Invalid GCP project ID"
        )
        String projectId,

        @NotBlank
        @Size(min = 4, max = 30)
        String displayName,

        @Pattern(regexp = "^(organizations|folders)/[0-9]+$")
        String parent,

        @Size(max = 64)
        Map<String, String> labels
    ) {}
