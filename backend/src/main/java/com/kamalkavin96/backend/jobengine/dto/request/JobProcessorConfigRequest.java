package com.kamalkavin96.backend.jobengine.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record JobProcessorConfigRequest(

        Boolean enabled,

        @Min(1)
        @Max(1000)
        Integer maxConcurrentExecutions

) {
}