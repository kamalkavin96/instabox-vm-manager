package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;

import lombok.Builder;

import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@Builder
public record JobSubmission(

        String jobType,

        Integer jobVersion,

        String jobName,

        String description,

        String provider,

        String accountId,

        String resourceId,

        String resourceName,

        String resourceLockKey,

        String parentJobId,

        String correlationId,

        String createdBy,

        String submissionKey,

        JobPriority priority,

        Instant scheduledAt,

        Map<String, Object> input

) {

    public JobSubmission {

        if (jobType == null || jobType.isBlank()) {

            throw new IllegalArgumentException(
                    "Job type is required");
        }

        if (jobVersion != null && jobVersion < 1) {

            throw new IllegalArgumentException(
                    "Invalid job version");
        }

        priority = priority == null
                ? JobPriority.NORMAL
                : priority;

        input = input == null

                ? Map.of()

                : Collections.unmodifiableMap(
                        new HashMap<>(input));
    }
}