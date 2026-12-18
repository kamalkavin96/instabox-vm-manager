package com.kamalkavin96.backend.tailscale.dto.request.dns;

import jakarta.validation.constraints.*;

import java.util.List;

public record TailscaleSearchPathsRequest(

        @NotNull
        @Size(max = 100)
        List<@NotBlank @Size(max = 253) String> searchPaths
    ) {}
