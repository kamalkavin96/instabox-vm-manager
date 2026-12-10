package com.kamalkavin96.backend.aiven.exception;

import lombok.Getter;

@Getter
public class AivenApiException extends RuntimeException {

    private final int status;

    private final String errorCode;

    public AivenApiException(
            int status,
            String errorCode,
            String message) {

        super(message);

        this.status = status;
        this.errorCode = errorCode;
    }
}