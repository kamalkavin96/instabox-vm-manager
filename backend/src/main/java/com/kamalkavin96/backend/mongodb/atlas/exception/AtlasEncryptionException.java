package com.kamalkavin96.backend.mongodb.atlas.exception;

import org.springframework.http.HttpStatus;

public class AtlasEncryptionException extends AtlasException {

    public AtlasEncryptionException(String message) {

        super(
                "ATLAS_ENCRYPTION_ERROR",
                message,
                HttpStatus.INTERNAL_SERVER_ERROR);
    }

    public AtlasEncryptionException(
            String message,
            Throwable cause) {

        super(
                "ATLAS_ENCRYPTION_ERROR",
                message,
                HttpStatus.INTERNAL_SERVER_ERROR,
                cause);
    }
}