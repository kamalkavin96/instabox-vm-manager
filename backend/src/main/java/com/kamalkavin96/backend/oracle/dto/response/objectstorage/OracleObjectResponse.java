package com.kamalkavin96.backend.oracle.dto.response.objectstorage;

import java.time.OffsetDateTime;

public record OracleObjectResponse(

        String name,

        Long size,

        String etag,

        String storageTier,

        String archivalState,

        OffsetDateTime timeCreated,

        OffsetDateTime timeModified

) {
}