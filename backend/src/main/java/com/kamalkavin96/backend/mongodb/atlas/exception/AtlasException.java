package com.kamalkavin96.backend.mongodb.atlas.exception;

import lombok.Getter;

import org.springframework.http.HttpStatus;

@Getter
public class AtlasException extends RuntimeException {

    private final String errorCode;

    private final HttpStatus status;

    public AtlasException(

            String errorCode,

            String message,

            HttpStatus status

    ) {

        super(message);

        this.errorCode = errorCode;

        this.status = status;
    }

    public AtlasException(

            String errorCode,

            String message,

            HttpStatus status,

            Throwable cause

    ) {

        super(message, cause);

        this.errorCode = errorCode;

        this.status = status;
    }
}