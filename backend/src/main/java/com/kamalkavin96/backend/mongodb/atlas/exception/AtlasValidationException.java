package com.kamalkavin96.backend.mongodb.atlas.exception;

import org.springframework.http.HttpStatus;

public class AtlasValidationException extends AtlasException {

    public AtlasValidationException(String message) {

        super(
                "ATLAS_VALIDATION_ERROR",
                message,
                HttpStatus.BAD_REQUEST
        );
    }

    public AtlasValidationException(

            String errorCode,

            String message

    ) {

        super(
                errorCode,
                message,
                HttpStatus.BAD_REQUEST
        );
    }
}