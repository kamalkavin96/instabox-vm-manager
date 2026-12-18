package com.kamalkavin96.backend.tailscale.dto.request.device;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TailscaleDeviceNameRequest(

        @NotBlank
        @Size(max = 63)
        @Pattern(regexp = "^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$")
        String name
    ) {}
