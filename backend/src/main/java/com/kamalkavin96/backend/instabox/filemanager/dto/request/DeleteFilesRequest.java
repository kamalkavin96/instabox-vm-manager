package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record DeleteFilesRequest(

        @NotEmpty
        @Size(max = 100)
        List<@NotBlank @Size(max = 4096) String> paths,

        boolean recursive
    ) {}
