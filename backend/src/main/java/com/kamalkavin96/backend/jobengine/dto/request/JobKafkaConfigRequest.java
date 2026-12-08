package com.kamalkavin96.backend.jobengine.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record JobKafkaConfigRequest(

        @NotNull
        @Min(1)
        @Max(32)
        Integer concurrency

) {
}