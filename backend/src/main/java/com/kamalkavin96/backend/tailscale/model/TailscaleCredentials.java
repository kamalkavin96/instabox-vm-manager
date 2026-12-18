package com.kamalkavin96.backend.tailscale.model;

import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;

public record TailscaleCredentials(

        String tailnet,
        TailscaleAuthenticationType authenticationType,
        String apiToken,
        String oauthClientId,
        String oauthClientSecret
    ) {
        @Override
        public String toString() {
            return "TailscaleCredentials["
                    + "tailnet="
                    + tailnet
                    + ", authenticationType="
                    + authenticationType
                    + ", credentials=REDACTED]";
        }
}
