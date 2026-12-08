package com.kamalkavin96.backend.jobengine.dto.request;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;

import jakarta.validation.constraints.NotNull;

public record JobPriorityUpdateRequest(

        @NotNull(message = "Priority is required")
        JobPriority priority

) {
}