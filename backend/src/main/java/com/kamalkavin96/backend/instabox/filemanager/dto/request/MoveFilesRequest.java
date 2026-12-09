package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import com.kamalkavin96.backend.instabox.filemanager.enums.FileConflictPolicy;

public record MoveFilesRequest(

        @NotEmpty
        @Size(max = 100)
        List<@NotBlank @Size(max = 4096) String> paths,

        @NotBlank
        @Size(max = 4096)
        String destination,

        FileConflictPolicy conflictPolicy

) {

    public MoveFilesRequest {

        if (conflictPolicy == null) {

            conflictPolicy = FileConflictPolicy.FAIL;
        }
    }
}