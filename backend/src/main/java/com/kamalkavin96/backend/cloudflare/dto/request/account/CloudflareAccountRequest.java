package com.kamalkavin96.backend.cloudflare.dto.request.account;

import jakarta.validation.constraints.NotBlank;

public record CloudflareAccountRequest(

        @NotBlank(message = "Cloudflare account ID is required")
        String accountId,

        @NotBlank(message = "Cloudflare API token is required")
        String apiToken

) {

    @Override
    public String toString() {

        return "CloudflareAccountRequest[accountId="
                + accountId
                + ", apiToken=REDACTED]";
    }
}