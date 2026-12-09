package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record DeleteFilesRequest(

        @NotEmpty
        @Size(max = 100)
        List<@NotBlank @Size(max = 4096) String> paths,

        boolean recursive

) {
}