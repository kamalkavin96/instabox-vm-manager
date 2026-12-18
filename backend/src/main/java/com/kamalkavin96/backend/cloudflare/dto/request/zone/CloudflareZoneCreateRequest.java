package com.kamalkavin96.backend.cloudflare.dto.request.zone;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CloudflareZoneCreateRequest(

        @NotBlank
        @Size(max = 253)
        String name,

        @Pattern(regexp = "full|partial|secondary|internal")
        String type
    ) {}
