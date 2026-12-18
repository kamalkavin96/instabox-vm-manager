package com.kamalkavin96.backend.tailscale.dto.request;

import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record TailscaleAccountRequest(

        @NotBlank
        @Size(max = 255)
        String accountName,

        @NotBlank
        @Size(max = 255)
        @Pattern(regexp = "^[a-zA-Z0-9@._-]+$")
        String tailnet,

        @NotNull
        TailscaleAuthenticationType authenticationType,

        @Size(max = 4096)
        String apiToken,

        @Size(max = 4096)
        String oauthClientId,

        @Size(max = 4096)
        String oauthClientSecret,

        OffsetDateTime tokenExpiresAt
    ) {
        @Override
        public String toString() {
            return "TailscaleAccountRequest["
                    + "accountName="
                    + accountName
                    + ", tailnet="
                    + tailnet
                    + ", authenticationType="
                    + authenticationType
                    + ", credentials=REDACTED]";
        }
}
