package com.kamalkavin96.backend.tailscale.dto.response.authkey;

public record TailscaleAuthKeyCreatedResponse(

    String authKey,

    TailscaleAuthKeyResponse metadata,

    boolean metadataSaved

) {

    @Override
    public String toString() {

        return "TailscaleAuthKeyCreatedResponse[" +
            "authKey=REDACTED, " +
            "metadataSaved=" + metadataSaved +
            "]";
    }
}