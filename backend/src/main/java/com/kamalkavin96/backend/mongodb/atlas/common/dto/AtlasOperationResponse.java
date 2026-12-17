package com.kamalkavin96.backend.mongodb.atlas.common.dto;

import java.time.Instant;

public record AtlasOperationResponse(

        boolean success,

        String message,

        Instant timestamp

) {

    public static AtlasOperationResponse success(
            String message
    ) {

        return new AtlasOperationResponse(
                true,
                message,
                Instant.now()
        );
    }
}