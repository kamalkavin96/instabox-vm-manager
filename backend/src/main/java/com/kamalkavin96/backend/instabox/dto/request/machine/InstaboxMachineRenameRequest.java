package com.kamalkavin96.backend.instabox.dto.request.machine;

import jakarta.validation.constraints.NotBlank;

public record InstaboxMachineRenameRequest(

        @NotBlank(message = "Machine name is required")
        String name
    ) {}
