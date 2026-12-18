package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameFileRequest(

        @NotBlank(message = "File path is required")
        @Size(max = 4096)
        String path,

        @NotBlank(message = "New name is required")
        @Size(max = 255)
        String newName
    ) {}
