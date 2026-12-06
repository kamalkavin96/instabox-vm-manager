package com.kamalkavin96.backend.cloudflare.dto.request.worker;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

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