package com.kamalkavin96.backend.tailscale.dto.request.dns;

import jakarta.validation.constraints.*;

import java.util.List;

public record TailscaleNameserversRequest(

        @NotNull
        @Size(max = 100)
        List<@NotBlank @Size(max = 2048) String> dns
    ) {}
