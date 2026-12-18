package com.kamalkavin96.backend.cloudflare.dto.request.worker;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

import java.time.LocalDate;
import java.util.List;

public record CloudflareWorkerSourceRequest(

        @NotBlank
        String sourceCode,

        @NotNull
        @PastOrPresent
        LocalDate compatibilityDate,

        List<String> compatibilityFlags
    ) {
        @Override
        public String toString() {
            return "CloudflareWorkerSourceRequest[sourceCode=REDACTED]";
        }
}
