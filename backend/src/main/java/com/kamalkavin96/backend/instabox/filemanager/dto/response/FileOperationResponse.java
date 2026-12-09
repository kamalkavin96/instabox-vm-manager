package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.time.Instant;

public record FileOperationResponse(

        boolean success,

        String operation,

        String path,

        String message,

        Instant completedAt

) {

    public static FileOperationResponse success(
            String operation,
            String path,
            String message) {

        return new FileOperationResponse(
                true,
                operation,
                path,
                message,
                Instant.now()
        );
    }
}