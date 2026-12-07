package com.kamalkavin96.backend.tailscale.dto.request.dns;

import java.util.List;

import jakarta.validation.constraints.*;

public record TailscaleSearchPathsRequest(

    @NotNull
    @Size(max = 100)
    List<
        @NotBlank
        @Size(max = 253)
        String
    > searchPaths

) {
}