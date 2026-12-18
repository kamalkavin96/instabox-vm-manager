package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import com.kamalkavin96.backend.instabox.filemanager.enums.FileType;

import java.time.Instant;

public record FileEntryResponse(

        String name,
        String path,
        FileType type,
        long size,
        String extension,
        Instant modifiedAt,
        Instant accessedAt,
        String permissions,
        String permissionText,
        int uid,
        int gid,
        boolean hidden,
        boolean symbolicLink
    ) {}
