package com.kamalkavin96.backend.tailscale.dto.request.dns;

import jakarta.validation.constraints.NotNull;

public record TailscaleDnsPreferencesRequest(

        @NotNull
        Boolean magicDNS
    ) {}
