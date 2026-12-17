package com.kamalkavin96.backend.mongodb.atlas.exception;

import org.springframework.http.HttpStatus;

public class AtlasAuthenticationException extends AtlasException {

    public AtlasAuthenticationException(String message) {

        super(
                "ATLAS_AUTHENTICATION_FAILED",
                message,
                HttpStatus.FORBIDDEN
        );
    }

    public AtlasAuthenticationException(

            String message,

            Throwable cause

    ) {

        super(
                "ATLAS_AUTHENTICATION_FAILED",
                message,
                HttpStatus.FORBIDDEN,
                cause
        );
    }
}