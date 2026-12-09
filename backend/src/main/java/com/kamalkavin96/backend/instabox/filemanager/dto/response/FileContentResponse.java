package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.time.Instant;

public record FileContentResponse(

        String name,

        String path,

        String content,

        String encoding,

        String language,

        long size,

        String version,

        Instant modifiedAt,

        boolean editable

) {
}