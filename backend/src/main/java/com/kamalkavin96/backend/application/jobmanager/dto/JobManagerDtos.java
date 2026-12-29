package com.kamalkavin96.backend.application.jobmanager.dto;

import java.time.Instant;

/** Read-only, provider-independent automation catalog. No raw job configuration or secrets. */
public final class JobManagerDtos {
    private JobManagerDtos() {}

    public record JobSummary(String id, String provider, String jobKey, String name,
                             String description, boolean registered, String targetPanel,
                             boolean enabled, String status, Instant nextRunAt,
                             Instant lastStartedAt, Instant lastFinishedAt, Instant heartbeatAt,
                             long runCount, int lastProcessedCount, Instant updatedAt) {}
}
