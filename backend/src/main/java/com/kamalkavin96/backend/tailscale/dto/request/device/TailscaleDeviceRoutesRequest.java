package com.kamalkavin96.backend.tailscale.dto.request.device;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TailscaleDeviceRoutesRequest(

    @NotNull
    List<@NotBlank String> routes

) {
}