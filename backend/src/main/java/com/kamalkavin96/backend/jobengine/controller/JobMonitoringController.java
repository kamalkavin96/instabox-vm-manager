package com.kamalkavin96.backend.jobengine.controller;

import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.services.JobMonitoringService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs")
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
@Tag(name = "Job Monitoring", description = "Job statistics and execution queue monitoring APIs")
public class JobMonitoringController {

    private final JobMonitoringService jobMonitoringService;

    // =====================================================
    // OVERALL STATISTICS
    // =====================================================

    @GetMapping("/statistics")
    @Operation(summary = "Get job statistics", description = "Returns overall job counts and success rate")
    public ResponseEntity<JobStatisticsResponse> getStatistics() {

        return ResponseEntity.ok(
                jobMonitoringService.getStatistics());
    }

    // =====================================================
    // PROVIDER STATISTICS
    // =====================================================

    @GetMapping("/statistics/providers")
    @Operation(summary = "Get provider statistics", description = "Returns job statistics grouped by cloud provider")
    public ResponseEntity<List<JobProviderStatisticsResponse>> getProviderStatistics() {

        return ResponseEntity.ok(
                jobMonitoringService.getProviderStatistics());
    }

    // =====================================================
    // EXECUTION QUEUE
    // =====================================================

    @GetMapping("/queue")
    @Operation(summary = "Get execution queue", description = """
            Returns pending jobs ordered by priority
            and creation time. Supports provider,
            status and execution-time filtering.
            """)
    public ResponseEntity<JobQueueResponse> getQueue(

            @Parameter(description = "Cloud provider") @RequestParam(required = false) String provider,

            @Parameter(description = "QUEUED, WAITING or RETRY_SCHEDULED") @RequestParam(required = false) JobStatus status,

            @Parameter(description = "Return only jobs currently due") @RequestParam(defaultValue = "false") boolean dueOnly,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(

                jobMonitoringService.getQueue(
                        provider,
                        status,
                        dueOnly,
                        page,
                        size));
    }

    // =====================================================
    // QUEUE SUMMARY
    // =====================================================

    @GetMapping("/queue/summary")
    @Operation(summary = "Get queue summary", description = "Returns pending, due and scheduled job counts")
    public ResponseEntity<JobQueueSummaryResponse> getQueueSummary() {

        return ResponseEntity.ok(
                jobMonitoringService.getQueueSummary());
    }
}