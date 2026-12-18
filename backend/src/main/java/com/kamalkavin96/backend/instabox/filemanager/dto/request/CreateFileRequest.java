package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateFileRequest(

        @NotBlank(message = "Directory path is required")
        @Size(max = 4096)
        String path,

        @NotBlank(message = "File name is required")
        @Size(max = 255)
        String name
    ) {}
