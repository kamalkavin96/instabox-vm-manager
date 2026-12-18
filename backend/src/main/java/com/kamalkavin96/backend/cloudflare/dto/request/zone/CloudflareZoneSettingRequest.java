package com.kamalkavin96.backend.cloudflare.dto.request.zone;

import jakarta.validation.constraints.NotNull;

import tools.jackson.databind.JsonNode;

public record CloudflareZoneSettingRequest(

        @NotNull
        JsonNode value
    ) {}
