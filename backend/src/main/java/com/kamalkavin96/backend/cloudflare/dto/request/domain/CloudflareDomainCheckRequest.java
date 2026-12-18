package com.kamalkavin96.backend.cloudflare.dto.request.domain;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CloudflareDomainCheckRequest(

        @NotEmpty
        @Size(max = 20)
        List<@NotBlank String> domains
    ) {}
