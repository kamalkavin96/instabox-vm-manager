package com.kamalkavin96.backend.aiven.dto.request;

import jakarta.validation.constraints.NotNull;

public record AivenServiceNotesRequest(@NotNull String notes) {
}
