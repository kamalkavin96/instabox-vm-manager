package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DuplicateFileRequest(

        @NotBlank
        @Size(max = 4096)
        String path,

        @NotBlank
        @Size(max = 255)
        String newName
    ) {}
