package com.kamalkavin96.backend.jobengine.dto.request;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Map;

public record JobSubmissionRequest(

        @NotBlank @Size(max = 150) String jobType,

        @Min(1) Integer jobVersion,

        @Size(max = 255) String jobName,

        @Size(max = 2000) String description,

        @Size(max = 255) String accountId,

        @Size(max = 255) String resourceId,

        @Size(max = 255) String resourceName,

        @Size(max = 100) String submissionKey,

        JobPriority priority,

        Instant scheduledAt,

        Map<String, Object> input

) {
}