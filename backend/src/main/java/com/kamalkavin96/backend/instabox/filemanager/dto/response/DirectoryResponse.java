package com.kamalkavin96.backend.instabox.filemanager.dto.response;

import java.util.List;

public record DirectoryResponse(
        String machineId, String path, String parentPath, String homePath,
        int totalEntries, long directoryCount, long fileCount,
        List<FileEntryResponse> entries, boolean truncated
) {
    public DirectoryResponse(String machineId, String path, String parentPath, String homePath,
            int totalEntries, long directoryCount, long fileCount, List<FileEntryResponse> entries) {
        this(machineId, path, parentPath, homePath, totalEntries, directoryCount, fileCount, entries, false);
    }
}
