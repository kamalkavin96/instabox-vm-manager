package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;

public record AivenOperationResponse(

        String operation,

        String resourceId,

        String status,

        String message,

        Instant completedAt

) {

    public static AivenOperationResponse success(
            String operation,
            String resourceId,
            String message
    ) {

        return new AivenOperationResponse(
                operation,
                resourceId,
                "SUCCESS",
                message,
                Instant.now()
        );
    }
}