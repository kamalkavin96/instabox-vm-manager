package com.kamalkavin96.backend.tailscale.dto.request.device;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;

import java.util.List;

public record TailscaleDeviceTagsRequest(

        @NotEmpty
        List<@NotBlank @Pattern(regexp = "^tag:[a-zA-Z0-9-]+$") String> tags
    ) {}
