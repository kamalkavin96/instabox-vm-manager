package com.kamalkavin96.backend.tailscale.dto.response;

import java.time.OffsetDateTime;

public record TailscaleVerificationResponse(

        boolean verified,

        String tailnet,

        int deviceCount,

        String message,

        OffsetDateTime verifiedAt

) {
}