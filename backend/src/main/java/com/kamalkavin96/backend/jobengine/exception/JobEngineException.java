package com.kamalkavin96.backend.jobengine.exception;

import lombok.Getter;

@Getter
public class JobEngineException extends RuntimeException {

    private final String errorCode;

    public JobEngineException(
            String errorCode,
            String message
    ) {

        super(message);
        this.errorCode = errorCode;
    }

    public JobEngineException(
            String errorCode,
            String message,
            Throwable cause
    ) {

        super(message, cause);
        this.errorCode = errorCode;
    }
}