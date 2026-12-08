package com.kamalkavin96.backend.jobengine.dto.response;

import lombok.Builder;

import java.time.Instant;

@Builder
public record JobQueueSummaryResponse(

        long totalPendingJobs,

        long queuedJobs,

        long waitingJobs,

        long retryScheduledJobs,

        long dueJobs,

        long scheduledJobs,

        long unscheduledJobs,

        long runningJobs,

        long pausedJobs,

        long recoveryRequiredJobs,

        Instant oldestDueAt,

        long oldestDueAgeSeconds,

        Instant nextScheduledExecutionAt,

        Instant generatedAt

) {
}