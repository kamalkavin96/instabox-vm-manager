package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.time.Instant;
import java.util.Map;

@Builder
public record JobStatisticsResponse(

        long totalJobs,

        long queuedJobs,

        long runningJobs,

        long waitingJobs,

        long retryScheduledJobs,

        long pauseRequestedJobs,

        long pausedJobs,

        long cancelRequestedJobs,

        long completedJobs,

        long failedJobs,

        long cancelledJobs,

        long recoveryRequiredJobs,

        long activeJobs,

        long terminalJobs,

        double successRate,

        Map<JobStatus, Long> statusCounts,

        Instant generatedAt

) {
}