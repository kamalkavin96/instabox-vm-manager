package com.kamalkavin96.backend.huggingface.exception;

import lombok.Getter;

@Getter
public class HuggingFaceApiException extends RuntimeException {

    private final int statusCode;
    private final String responseBody;

    public HuggingFaceApiException(
            int statusCode,
            String responseBody) {

        super("Hugging Face API failed with status: " + statusCode);

        this.statusCode = statusCode;
        this.responseBody = responseBody;
    }
}