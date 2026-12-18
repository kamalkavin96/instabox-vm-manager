package com.kamalkavin96.backend.gcp.dto.request.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record GcpProjectMoveRequest(

        @NotBlank
        @Pattern(regexp = "^(organizations|folders)/[0-9]+$")
        String destinationParent
    ) {}
