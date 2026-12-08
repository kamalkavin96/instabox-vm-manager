package com.kamalkavin96.backend.jobengine.controller;

import java.security.Principal;
import java.util.Locale;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.kamalkavin96.backend.jobengine.dto.internal.JobSseSubscription;
import com.kamalkavin96.backend.jobengine.dto.response.JobSseStatisticsResponse;
import com.kamalkavin96.backend.jobengine.sse.JobSseConnectionManager;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.servlet.http.HttpServletRequest;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs/events")
@ConditionalOnProperty(
        prefix = "job-engine",
        name = {"enabled", "sse.enabled"},
        havingValue = "true")
@Tag(
        name = "Job Engine SSE",
        description = "Real-time job engine monitoring")
public class JobSseController {

    private final JobSseConnectionManager connectionManager;

    // =====================================================
    // SUBSCRIBE TO SSE EVENTS
    // =====================================================

    @GetMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Subscribe to real-time job engine events")
    public ResponseEntity<SseEmitter> subscribe(

            @RequestParam(required = false)
            String jobId,

            @RequestParam(required = false)
            String provider,

            @RequestParam(defaultValue = "true")
            boolean includeLogs,

            @RequestParam(defaultValue = "true")
            boolean includeMetrics,

            Principal principal,

            HttpServletRequest request) {

        String clientId = principal != null

                ? principal.getName()

                : request.getRemoteAddr();

        JobSseSubscription subscription =
                JobSseSubscription.builder()

                        .clientId(clientId)

                        .jobId(normalize(jobId))

                        .provider(normalizeProvider(provider))

                        .includeLogs(includeLogs)

                        .includeMetrics(includeMetrics)

                        .build();

        SseEmitter emitter =
                connectionManager.connect(subscription);

        return ResponseEntity.ok()

                .contentType(MediaType.TEXT_EVENT_STREAM)

                .header("Cache-Control", "no-cache, no-transform")

                .header("X-Accel-Buffering", "no")

                .body(emitter);
    }

    // =====================================================
    // SSE CONNECTION STATISTICS
    // =====================================================

    @GetMapping("/connections")
    @Operation(summary = "Get SSE connection statistics")
    public ResponseEntity<JobSseStatisticsResponse> getConnections() {

        return ResponseEntity.ok(

                connectionManager.getStatistics());
    }

    // =====================================================
    // NORMALIZE FILTERS
    // =====================================================

    private String normalize(String value) {

        return value == null || value.isBlank()

                ? null

                : value.trim();
    }

    private String normalizeProvider(String provider) {

        String normalized = normalize(provider);

        return normalized == null

                ? null

                : normalized.toLowerCase(Locale.ROOT);
    }
}