package com.kamalkavin96.backend.tailscale.dto.request.dns;

import java.util.List;
import java.util.Map;

import jakarta.validation.constraints.*;

public record TailscaleSplitDnsRequest(

    @NotNull
    @Size(max = 100)
    Map<
        @NotBlank
        @Size(max = 253)
        String,

        @NotNull
        @Size(min = 1, max = 100)
        List<
            @NotBlank
            @Size(max = 2048)
            String
        >
    > domains

) {
}