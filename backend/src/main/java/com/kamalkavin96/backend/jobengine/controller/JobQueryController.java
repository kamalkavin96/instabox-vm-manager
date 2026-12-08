package com.kamalkavin96.backend.jobengine.controller;

import java.util.List;

import org.springdoc.core.annotations.ParameterObject;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.kamalkavin96.backend.jobengine.dto.request.JobFilterRequest;
import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.enums.JobAttemptStatus;
import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;
import com.kamalkavin96.backend.jobengine.services.JobQueryService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs")
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
@Tag(name = "Job Queries", description = "Job monitoring and execution history APIs")
public class JobQueryController {

    private final JobQueryService jobQueryService;

    // =====================================================
    // GET ALL JOBS
    // =====================================================

    @GetMapping
    @Operation(summary = "List jobs", description = """
            Returns paginated jobs with optional filters
            and sorting.
            """)
    public ResponseEntity<PageResponse<JobSummaryResponse>> getJobs(

            @Valid @ParameterObject @ModelAttribute JobFilterRequest filter

    ) {

        return ResponseEntity.ok(
                jobQueryService.getJobs(filter));
    }

    // =====================================================
    // GET JOB DETAILS
    // =====================================================

    @GetMapping("/{jobId}")
    @Operation(summary = "Get job details")
    public ResponseEntity<JobDetailsResponse> getJob(

            @Parameter(description = "Unique job identifier") @PathVariable String jobId

    ) {

        return ResponseEntity.ok(
                jobQueryService.getJob(jobId));
    }

    // =====================================================
    // GET JOB STEPS
    // =====================================================

    @GetMapping("/{jobId}/steps")
    @Operation(summary = "Get all execution steps")
    public ResponseEntity<List<JobStepResponse>> getJobSteps(

            @PathVariable String jobId

    ) {

        return ResponseEntity.ok(
                jobQueryService.getJobSteps(jobId));
    }

    // =====================================================
    // GET INDIVIDUAL STEP
    // =====================================================

    @GetMapping("/{jobId}/steps/{stepName}")
    @Operation(summary = "Get individual execution step")
    public ResponseEntity<JobStepResponse> getJobStep(

            @PathVariable String jobId,
            @PathVariable String stepName

    ) {

        return ResponseEntity.ok(
                jobQueryService.getJobStep(
                        jobId,
                        stepName));
    }

    // =====================================================
    // GET EXECUTION ATTEMPTS
    // =====================================================

    @GetMapping("/{jobId}/attempts")
    @Operation(summary = "Get paginated execution attempts")
    public ResponseEntity<PageResponse<JobAttemptResponse>> getJobAttempts(

            @PathVariable String jobId,

            @RequestParam(required = false) String stepName,

            @RequestParam(required = false) JobAttemptStatus status,

            @RequestParam(defaultValue = "0") @Min(0) int page,

            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size

    ) {

        return ResponseEntity.ok(

                jobQueryService.getJobAttempts(
                        jobId,
                        stepName,
                        status,
                        page,
                        size));
    }

    // =====================================================
    // GET JOB LOGS
    // =====================================================

    @GetMapping("/{jobId}/logs")
    @Operation(summary = "Get job execution logs", description = """
            Supports pagination, step filtering,
            log-level filtering and incremental polling
            using afterId.
            """)
    public ResponseEntity<PageResponse<JobLogResponse>> getJobLogs(

            @PathVariable String jobId,

            @RequestParam(required = false) String stepName,

            @RequestParam(required = false) JobLogLevel logLevel,

            @Parameter(description = "Return logs with ID greater than this value") @RequestParam(required = false) @Min(0) Long afterId,

            @RequestParam(defaultValue = "0") @Min(0) int page,

            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size

    ) {

        return ResponseEntity.ok(

                jobQueryService.getJobLogs(
                        jobId,
                        stepName,
                        logLevel,
                        afterId,
                        page,
                        size));
    }
}