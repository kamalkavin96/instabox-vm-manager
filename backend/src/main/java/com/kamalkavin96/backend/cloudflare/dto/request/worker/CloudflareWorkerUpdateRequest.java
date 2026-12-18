package com.kamalkavin96.backend.cloudflare.dto.request.worker;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public record CloudflareWorkerUpdateRequest(

        @Size(min = 1, max = 63)
        @Pattern(regexp = "^[a-z0-9][a-z0-9-]*$")
        String name,

        Boolean logpush,
        List<String> tags,
        Map<String, Object> observability,
        Map<String, Object> subdomain,
        List<Map<String, Object>> tailConsumers
    ) {}
