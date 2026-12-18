package com.kamalkavin96.backend.aiven.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AivenServicePowerRequest(

        @NotBlank(message = "Aiven account user ID is required")
        @Size(max = 256, message = "User ID is too long")
        String userId,

        Boolean confirmDataLoss

) {}