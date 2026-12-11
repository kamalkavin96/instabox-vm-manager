package com.kamalkavin96.backend.aiven.exception;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;

import lombok.Getter;

@Getter
public class AivenException extends RuntimeException {

    private final AivenErrorCode errorCode;

    public AivenException(AivenErrorCode errorCode) {

        super(errorCode.getMessage());

        this.errorCode = errorCode;
    }

    public AivenException(
            AivenErrorCode errorCode,
            Throwable cause) {

        super(errorCode.getMessage(), cause);

        this.errorCode = errorCode;
    }
}