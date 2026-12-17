package com.kamalkavin96.backend.mongodb.atlas.exception;

import java.time.Instant;
import java.util.Map;

public record AtlasErrorResponse(

        boolean success,

        int status,

        String errorCode,

        String message,

        String path,

        Map<String, String> fieldErrors,

        Instant timestamp

) {

    public static AtlasErrorResponse of(

            int status,

            String errorCode,

            String message,

            String path

    ) {

        return new AtlasErrorResponse(

                false,

                status,

                errorCode,

                message,

                path,

                Map.of(),

                Instant.now());
    }

    public static AtlasErrorResponse validation(

            int status,

            String message,

            String path,

            Map<String, String> fieldErrors

    ) {

        return new AtlasErrorResponse(

                false,

                status,

                "ATLAS_VALIDATION_ERROR",

                message,

                path,

                Map.copyOf(fieldErrors),

                Instant.now());
    }
}