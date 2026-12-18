package com.kamalkavin96.backend.tailscale.dto.response.device;

import java.util.List;

public record TailscaleDeviceRoutesResponse(

        List<String> advertisedRoutes,
        List<String> enabledRoutes
    ) {}
