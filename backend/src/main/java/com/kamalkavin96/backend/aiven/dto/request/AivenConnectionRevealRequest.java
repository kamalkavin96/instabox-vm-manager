package com.kamalkavin96.backend.aiven.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AivenConnectionRevealRequest(@NotBlank @Size(max = 64) String key) {}
