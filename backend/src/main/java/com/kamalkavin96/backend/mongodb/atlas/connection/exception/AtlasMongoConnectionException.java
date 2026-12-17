package com.kamalkavin96.backend.mongodb.atlas.connection.exception;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;

import org.springframework.http.HttpStatus;

public class AtlasMongoConnectionException
        extends AtlasException {

    public AtlasMongoConnectionException(String message) {

        super(

                "ATLAS_MONGO_CONNECTION_ERROR",

                message,

                HttpStatus.BAD_GATEWAY);
    }

    public AtlasMongoConnectionException(

            String errorCode,

            String message,

            HttpStatus status) {

        super(

                errorCode,

                message,

                status);
    }
}