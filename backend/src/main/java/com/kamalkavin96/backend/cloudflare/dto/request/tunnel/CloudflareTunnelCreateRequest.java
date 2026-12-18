package com.kamalkavin96.backend.cloudflare.dto.request.tunnel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CloudflareTunnelCreateRequest(

        @NotBlank
        @Size(max = 255)
        String name
    ) {}
