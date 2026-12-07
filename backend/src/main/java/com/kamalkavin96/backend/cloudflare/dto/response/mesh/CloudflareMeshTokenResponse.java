package com.kamalkavin96.backend.cloudflare.dto.response.mesh;

public record CloudflareMeshTokenResponse(

        String nodeId,

        String token

) {

    @Override
    public String toString() {

        return "CloudflareMeshTokenResponse[nodeId="
                + nodeId
                + ", token=REDACTED]";
    }
}