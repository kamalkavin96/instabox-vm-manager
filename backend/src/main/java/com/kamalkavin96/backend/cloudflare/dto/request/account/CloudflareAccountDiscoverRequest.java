package com.kamalkavin96.backend.cloudflare.dto.request.account;

import jakarta.validation.constraints.NotBlank;

public record CloudflareAccountDiscoverRequest(

        @NotBlank(message = "Cloudflare API token is required")
        String apiToken
    ) {
        @Override
        public String toString() {
            return "CloudflareAccountDiscoverRequest[apiToken=REDACTED]";
        }
}
