package com.kamalkavin96.backend.jobengine.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.services.JobProcessorManagementService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs/processor")
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
@Tag(
        name = "Job Processor Management",
        description = "Central job processor monitoring and lifecycle management")
public class JobProcessorController {

    private final JobProcessorManagementService service;

    // =====================================================
    // CURRENT PROCESSOR
    // =====================================================

    @GetMapping
    @Operation(
            summary = "Get current processor",
            description = "Returns the current application instance's job processor")
    public ResponseEntity<JobProcessorResponse>
            getCurrentProcessor() {

        return ResponseEntity.ok(

                service.getCurrentProcessor());
    }

    // =====================================================
    // PROCESSOR INSTANCES
    // =====================================================

    @GetMapping("/instances")
    @Operation(
            summary = "Get all processor instances",
            description = "Returns registered processor instances and their last persisted statuses")
    public ResponseEntity<List<JobProcessorResponse>>
            getProcessors() {

        return ResponseEntity.ok(

                service.getProcessors());
    }

    // =====================================================
    // PROCESSOR METRICS
    // =====================================================

    @GetMapping("/metrics")
    @Operation(
            summary = "Get processor metrics",
            description = "Returns execution counters, utilization and dispatch metrics")
    public ResponseEntity<JobProcessorMetricsResponse>
            getMetrics() {

        return ResponseEntity.ok(

                service.getMetrics());
    }

    // =====================================================
    // ACTIVE EXECUTIONS
    // =====================================================

    @GetMapping("/active")
    @Operation(
            summary = "Get active executions",
            description = "Returns currently registered local job executions")
    public ResponseEntity<List<JobActiveExecutionResponse>>
            getActiveExecutions() {

        return ResponseEntity.ok(

                service.getActiveExecutions());
    }

    // =====================================================
    // PROVIDER CONCURRENCY
    // =====================================================

    @GetMapping("/providers")
    @Operation(
            summary = "Get provider concurrency",
            description = "Returns provider-level execution limits and utilization")
    public ResponseEntity<List<JobProviderConcurrencyResponse>>
            getProviders() {

        return ResponseEntity.ok(

                service.getProviderConcurrency());
    }

    // =====================================================
    // PAUSE PROCESSOR
    // =====================================================

    @PostMapping("/pause")
    @Operation(
            summary = "Pause job processor",
            description = "Stops accepting new executions while allowing active executions to finish")
    public ResponseEntity<JobProcessorActionResponse>
            pause() {

        return ResponseEntity.ok(

                service.pause());
    }

    // =====================================================
    // RESUME PROCESSOR
    // =====================================================

    @PostMapping("/resume")
    @Operation(
            summary = "Resume job processor",
            description = "Enables job dispatching and execution")
    public ResponseEntity<JobProcessorActionResponse>
            resume() {

        return ResponseEntity.ok(

                service.resume());
    }

    // =====================================================
    // DRAIN PROCESSOR
    // =====================================================

    @PostMapping("/drain")
    @Operation(
            summary = "Drain job processor",
            description = "Stops accepting new executions and transitions to PAUSED when all active executions finish")
    public ResponseEntity<JobProcessorActionResponse>
            drain() {

        return ResponseEntity.accepted()

                .body(service.drain());
    }
}