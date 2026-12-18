package com.kamalkavin96.backend.huggingface.dto.request.account;

import jakarta.validation.constraints.NotBlank;

public record HuggingFaceAccountRequest(

        @NotBlank(message = "Hugging Face API key is required")
        String apiKey
    ) {
        @Override
        public String toString() {
            return "HuggingFaceAccountRequest[apiKey=REDACTED]";
        }
}
