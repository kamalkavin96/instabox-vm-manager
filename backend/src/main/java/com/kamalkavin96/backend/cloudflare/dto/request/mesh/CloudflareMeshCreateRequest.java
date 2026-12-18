package com.kamalkavin96.backend.cloudflare.dto.request.mesh;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CloudflareMeshCreateRequest(

        @NotBlank
        @Size(max = 255)
        String name,

        Boolean ha
    ) {}
