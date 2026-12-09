package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.time.Instant;

public record FileConnectionResponse(

        String machineId,

        boolean configured,

        boolean connected,

        String status,

        String homePath,

        String message,

        Instant checkedAt

) {
}