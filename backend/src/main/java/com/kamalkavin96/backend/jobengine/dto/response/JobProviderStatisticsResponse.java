package com.kamalkavin96.backend.jobengine.dto.response;

import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

import java.util.Map;

@Builder
public record JobProviderStatisticsResponse(

        String provider,

        boolean configured,

        boolean enabled,

        int maxConcurrentExecutions,

        long totalJobs,

        long queuedJobs,

        long runningJobs,

        long waitingJobs,

        long retryScheduledJobs,

        long pausedJobs,

        long completedJobs,

        long failedJobs,

        long cancelledJobs,

        long recoveryRequiredJobs,

        double successRate,

        Map<JobStatus, Long> statusCounts

) {
}