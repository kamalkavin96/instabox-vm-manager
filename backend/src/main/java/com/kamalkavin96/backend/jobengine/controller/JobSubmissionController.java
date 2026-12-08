package com.kamalkavin96.backend.jobengine.controller;

import java.security.Principal;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.dto.request.JobSubmissionRequest;
import com.kamalkavin96.backend.jobengine.dto.response.JobSubmissionResponse;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.services.JobSubmissionService;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/jobs")
@Tag(name = "Job Submission", description = "Centralized background job submission APIs")
// @ConditionalOnProperty(prefix = "job-engine.demo", name = "enabled",
// havingValue = "true")
public class JobSubmissionController {

        private final JobSubmissionService submissionService;

        @PostMapping("/submit")
        public ResponseEntity<JobSubmissionResponse> submit(
                        @Valid @RequestBody JobSubmissionRequest request,

                        @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,

                        Principal principal) {

                if (!"system.demo.execute".equals(request.jobType())) {

                        throw new JobEngineException(
                                        "JOB_TYPE_NOT_ALLOWED",
                                        "Only demo job submission is allowed "
                                                        + "through this endpoint");
                }

                if (idempotencyKey != null
                                && request.submissionKey() != null
                                && !idempotencyKey.equals(
                                                request.submissionKey())) {

                        throw new JobEngineException(
                                        "IDEMPOTENCY_KEY_MISMATCH",
                                        "Header and body idempotency keys do not match");
                }

                String createdBy = principal != null
                                ? principal.getName()
                                : "local-demo";

                JobSubmission submission = JobSubmission.builder()
                                .jobType(request.jobType())
                                .jobVersion(request.jobVersion())
                                .jobName(request.jobName())
                                .description(request.description())
                                .provider("system")
                                .createdBy(createdBy)
                                .priority(request.priority())
                                .scheduledAt(request.scheduledAt())

                                .submissionKey(
                                                idempotencyKey != null
                                                                ? idempotencyKey
                                                                : request.submissionKey())

                                .input(request.input())
                                .build();

                JobSubmissionResponse response = submissionService.submit(submission);

                return ResponseEntity
                                .status(HttpStatus.ACCEPTED)
                                .body(response);
        }
}