package com.kamalkavin96.backend.gcp.dto.request.project;

import jakarta.validation.constraints.Size;

import java.util.Map;

public record GcpProjectUpdateRequest(

        @Size(min = 4, max = 30)
        String displayName,

        @Size(max = 64)
        Map<String, String> labels,

        String etag
    ) {}
