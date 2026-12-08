package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@Builder
public record JobResult(

        String jobId,

        String jobType,

        JobStatus status,

        int progress,

        int totalSteps,

        int completedSteps,

        Map<String, Object> output,

        String errorCode,

        String errorMessage,

        Instant startedAt,

        Instant completedAt,

        Long durationMs

) {

    public JobResult {

        output = output == null

                ? Map.of()

                : Collections.unmodifiableMap(
                        new HashMap<>(output));
    }

    public boolean isSuccessful() {

        return status == JobStatus.COMPLETED;
    }

    public boolean isFailed() {

        return status == JobStatus.FAILED;
    }
}