package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateFolderRequest(

        @NotBlank(message = "Directory path is required")
        @Size(max = 4096)
        String path,

        @NotBlank(message = "Folder name is required")
        @Size(max = 255)
        String name
    ) {}
