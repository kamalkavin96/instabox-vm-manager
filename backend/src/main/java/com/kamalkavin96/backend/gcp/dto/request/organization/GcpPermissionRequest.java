package com.kamalkavin96.backend.gcp.dto.request.organization;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record GcpPermissionRequest(

        @NotEmpty
        @Size(max = 100)
        List<@NotBlank String> permissions

) {
}