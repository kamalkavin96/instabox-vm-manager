package com.kamalkavin96.backend.mongodb.atlas.exception;

import org.springframework.http.HttpStatus;

public class AtlasConflictException extends AtlasException {

    public AtlasConflictException(String message) {

        super(
                "ATLAS_CONFLICT",
                message,
                HttpStatus.CONFLICT
        );
    }

    public AtlasConflictException(

            String errorCode,

            String message

    ) {

        super(
                errorCode,
                message,
                HttpStatus.CONFLICT
        );
    }
}