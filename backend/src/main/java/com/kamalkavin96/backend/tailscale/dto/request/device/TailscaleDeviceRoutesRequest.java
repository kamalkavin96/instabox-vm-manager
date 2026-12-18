package com.kamalkavin96.backend.tailscale.dto.request.device;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record TailscaleDeviceRoutesRequest(

        @NotNull
        List<@NotBlank String> routes
    ) {}
