package com.kamalkavin96.backend.jobengine.dto.internal;

import java.util.Objects;

import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;

import lombok.Builder;

@Builder
public record JobSseSubscription(

        String clientId,

        String jobId,

        String provider,

        boolean includeLogs,

        boolean includeMetrics

) {

    public boolean matches(JobSseEvent event) {

        if (event == null) {
            return false;
        }

        JobSseEventType type = event.eventType();

        if (type == JobSseEventType.CONNECTED
                || type == JobSseEventType.HEARTBEAT
                || type == JobSseEventType.RESYNC_REQUIRED) {

            return true;
        }

        if (type == JobSseEventType.JOB_LOG_CREATED
                && !includeLogs) {

            return false;
        }

        if (type == JobSseEventType.PROCESSOR_METRICS_UPDATED
                && !includeMetrics) {

            return false;
        }

        if (jobId != null
                && !Objects.equals(jobId, event.jobId())) {

            return false;
        }

        if (provider != null
                && !Objects.equals(provider, event.provider())) {

            return false;
        }

        return true;
    }
}