package com.kamalkavin96.backend.cloudflare.dto.response.tunnel;

public record CloudflareTunnelTokenResponse(

        String tunnelId,

        String token

) {

    @Override
    public String toString() {

        return "CloudflareTunnelTokenResponse[tunnelId="
                + tunnelId
                + ", token=REDACTED]";
    }
}