package com.kamalkavin96.backend.dto.cloudflare.request;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record CreateWorkerRequest(

        @NotBlank(message = "Worker name is required")
        String name,

        List<String> tags

) {
}