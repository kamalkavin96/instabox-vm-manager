package com.kamalkavin96.backend.mongodb.atlas.exception;

import org.springframework.http.HttpStatus;

public class AtlasResourceNotFoundException extends AtlasException {

    public AtlasResourceNotFoundException(String message) {

        super(
                "ATLAS_RESOURCE_NOT_FOUND",
                message,
                HttpStatus.NOT_FOUND
        );
    }

    public AtlasResourceNotFoundException(

            String resourceType,

            Object resourceId

    ) {

        this(
                "%s not found with ID: %s"
                        .formatted(resourceType, resourceId)
        );
    }
}