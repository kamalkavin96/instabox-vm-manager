package com.kamalkavin96.backend.tailscale.dto.request.device;

import jakarta.validation.constraints.NotNull;

public record TailscaleDeviceKeyRequest(

        @NotNull
        Boolean keyExpiryDisabled
    ) {}
