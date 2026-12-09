package com.kamalkavin96.backend.instabox.filemanager.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record FilePermissionRequest(

        @NotEmpty
        @Size(max = 100)
        List<@NotBlank @Size(max = 4096) String> paths,

        @NotBlank
        @Pattern(
                regexp = "[0-7]{3}",
                message = "Permissions must be a three-digit octal value"
        )
        String permissions

) {
}