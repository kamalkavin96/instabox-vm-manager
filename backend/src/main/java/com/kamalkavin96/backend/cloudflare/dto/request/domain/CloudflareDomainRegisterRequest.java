package com.kamalkavin96.backend.cloudflare.dto.request.domain;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CloudflareDomainRegisterRequest(

        @NotBlank
        String domainName,

        @NotNull
        Boolean autoRenew,

        @NotNull
        @DecimalMin("0.00")
        BigDecimal expectedRegistrationCost,

        @NotNull
        @DecimalMin("0.00")
        BigDecimal expectedRenewalCost,

        @NotBlank
        String currency,

        @AssertTrue
        boolean confirmed
    ) {}
