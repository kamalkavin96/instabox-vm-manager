package com.kamalkavin96.backend.cloudflare.dto.request.domain;

import jakarta.validation.constraints.NotNull;

public record CloudflareDomainUpdateRequest(

        @NotNull
        Boolean autoRenew
    ) {}
