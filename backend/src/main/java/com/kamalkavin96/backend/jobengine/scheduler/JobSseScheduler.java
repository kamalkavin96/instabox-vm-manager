package com.kamalkavin96.backend.jobengine.scheduler;

import java.time.Instant;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.properties.JobSseProperties;
import com.kamalkavin96.backend.jobengine.services.JobProcessorManagementService;
import com.kamalkavin96.backend.jobengine.services.JobProcessorService;
import com.kamalkavin96.backend.jobengine.sse.JobSseConnectionManager;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = {"enabled", "sse.enabled"},
        havingValue = "true")
public class JobSseScheduler {

    private final JobSseProperties properties;

    private final JobSseConnectionManager connectionManager;

    private final JobSseEventPublisher eventPublisher;

    private final JobProcessorService processorService;

    private final JobProcessorManagementService managementService;

    // =====================================================
    // HEARTBEAT
    // =====================================================

    @Scheduled(

            fixedDelayString =
                    "${job-engine.sse.heartbeat-interval:15s}",

            initialDelayString = "5s")
    public void sendHeartbeat() {

        if (!connectionManager.hasConnections()) {
            return;
        }

        eventPublisher.publishGlobal(

                JobSseEventType.HEARTBEAT,

                Map.of(

                        "timestamp", Instant.now().toString()));
    }

    // =====================================================
    // PROCESSOR METRICS
    // =====================================================

    @Scheduled(

            fixedDelayString =
                    "${job-engine.sse.metrics-interval:5s}",

            initialDelayString = "10s")
    public void publishProcessorMetrics() {

        if (!properties.isMetricsEnabled()
                || !processorService.isReady()
                || !connectionManager.hasMetricsSubscribers()) {

            return;
        }

        try {

            eventPublisher.publishGlobal(

                    JobSseEventType.PROCESSOR_METRICS_UPDATED,

                    managementService.getMetrics());

        } catch (Exception exception) {

            log.warn(

                    "Unable to publish processor metrics",

                    exception);
        }
    }
}