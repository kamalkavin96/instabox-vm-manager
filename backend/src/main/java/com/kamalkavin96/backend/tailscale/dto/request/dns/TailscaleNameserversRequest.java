package com.kamalkavin96.backend.tailscale.dto.request.dns;

import java.util.List;

import jakarta.validation.constraints.*;

public record TailscaleNameserversRequest(

    @NotNull
    @Size(max = 100)
    List<
        @NotBlank
        @Size(max = 2048)
        String
    > dns

) {
}