package com.kamalkavin96.backend.tailscale.dto.request.authkey;

import jakarta.validation.constraints.*;

import java.util.List;

public record TailscaleAuthKeyCreateRequest(

        @Size(max = 50)
        String description,

        @NotNull
        Boolean reusable,

        @NotNull
        Boolean ephemeral,

        @NotNull
        Boolean preauthorized,

        @NotNull
        @Min(1)
        @Max(90)
        Integer expiryDays,

        @NotNull
        @Size(max = 100)
        List<@NotBlank @Pattern(regexp = "^tag:[a-zA-Z0-9-]+$") String> tags
    ) {}
