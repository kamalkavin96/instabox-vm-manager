package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobControlAction;
import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.time.Instant;

@Builder
public record JobActionResponse(

        String jobId,

        JobControlAction action,

        JobStatus previousStatus,

        JobStatus currentStatus,

        JobControlAction requestedAction,

        JobPriority priority,

        boolean deferred,

        String message,

        Instant nextExecutionAt,

        Instant timestamp

) {
}