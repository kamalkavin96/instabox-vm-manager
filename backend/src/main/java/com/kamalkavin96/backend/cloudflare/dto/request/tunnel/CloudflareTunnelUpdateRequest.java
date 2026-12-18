package com.kamalkavin96.backend.cloudflare.dto.request.tunnel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CloudflareTunnelUpdateRequest(

        @NotBlank
        @Size(max = 255)
        String name
    ) {}
