package com.kamalkavin96.backend.cloudflare.dto.request.worker;

import jakarta.validation.constraints.NotBlank;

public record CloudflareWorkerSecretRequest(

        @NotBlank
        String name,

        @NotBlank
        String text

) {

    @Override
    public String toString() {

        return "CloudflareWorkerSecretRequest[name="
                + name
                + ", text=REDACTED]";
    }
}