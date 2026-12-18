package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateFileRequest(

        @NotBlank
        @Size(max = 4096)
        String path,

        @NotNull
        String content,

        @NotBlank
        String version
    ) {}
