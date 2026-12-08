package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobRetryPolicy;
import com.kamalkavin96.backend.jobengine.core.JobStepDefinition;
import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.JobEventType;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.enums.JobStepStatus;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.exception.JobConflictException;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;
import com.kamalkavin96.backend.jobengine.repository.JobStepRepository;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.utils.JobIdGenerator;
import com.kamalkavin96.backend.jobengine.utils.JobPayloadUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobSubmissionPersistenceService {

    private final JobRepository jobRepository;
    private final JobStepRepository jobStepRepository;
    private final JobResourceLockService resourceLockService;
    private final JobLogService jobLogService;
    private final JobOutboxService outboxService;
    private final JobEngineProperties properties;
    private final JobSseEventPublisher sseEventPublisher;

    // =====================================================
    // PERSIST JOB
    // =====================================================

    @Transactional
    public JobEntity persist(
            JobSubmission submission,
            JobDefinition definition,
            String submissionScope,
            String submissionHash) {

        if (submission.submissionKey() != null) {

            var existing = jobRepository
                    .findBySubmissionScopeAndSubmissionKey(
                            submissionScope,
                            submission.submissionKey());

            if (existing.isPresent()) {

                JobEntity existingJob = existing.get();

                if (!Objects.equals(
                        submissionHash,
                        existingJob.getSubmissionHash())) {

                    throw new JobConflictException(
                            "Idempotency key already used "
                                    + "with a different request");
                }

                return existingJob;
            }
        }

        String jobId = JobIdGenerator.generateJobId();

        Instant now = Instant.now();

        Instant executionTime =
                submission.scheduledAt() == null
                        || submission.scheduledAt().isBefore(now)
                        ? now
                        : submission.scheduledAt();

        JobEntity job = buildJob(
                jobId,
                submission,
                definition,
                submissionScope,
                submissionHash,
                executionTime);

        jobRepository.saveAndFlush(job);

        // Acquire the logical resource lock.

        if (definition.resourceLockRequired()) {

            resourceLockService.acquire(
                    submission.resourceLockKey(),
                    jobId,
                    definition.provider(),
                    submission.resourceId());
        }

        // Persist all execution steps.

        List<JobStepEntity> steps =
                buildSteps(jobId, definition);

        jobStepRepository.saveAll(steps);

        // Persist initial log.

        jobLogService.info(
                jobId,
                "Job submitted successfully");

        // Persist Kafka outbox event.

        outboxService.enqueue(
                job,
                JobEventType.JOB_SUBMITTED,
                executionTime);

        // Publish SSE notifications after commit.

        publishSubmissionEvents(job);

        return job;
    }

    // =====================================================
    // BUILD JOB ENTITY
    // =====================================================

    private JobEntity buildJob(
            String jobId,
            JobSubmission submission,
            JobDefinition definition,
            String submissionScope,
            String submissionHash,
            Instant executionTime) {

        return JobEntity.builder()
                .jobId(jobId)
                .parentJobId(submission.parentJobId())

                .jobType(definition.jobType())
                .jobVersion(definition.version())

                .jobName(defaultIfBlank(
                        submission.jobName(),
                        definition.displayName()))

                .description(defaultIfBlank(
                        submission.description(),
                        definition.description()))

                .provider(definition.provider())
                .accountId(submission.accountId())

                .resourceId(submission.resourceId())
                .resourceName(submission.resourceName())
                .resourceLockKey(submission.resourceLockKey())

                .executionType(definition.executionType())
                .status(JobStatus.QUEUED)

                .priority(submission.priority())
                .priorityWeight(
                        submission.priority().getWeight())

                .progress(0)
                .totalSteps(definition.totalSteps())
                .completedSteps(0)

                .inputPayload(
                        JobPayloadUtils.mutableCopy(
                                submission.input()))

                .contextPayload(new HashMap<>())
                .outputPayload(new HashMap<>())

                .retryCount(0)
                .maxRetries(Math.max(
                        0,
                        properties.getRetry().getMaxAttempts() - 1))

                .fencingToken(0L)
                .nextExecutionAt(executionTime)

                .createdBy(submission.createdBy())

                .correlationId(defaultIfBlank(
                        submission.correlationId(),
                        JobIdGenerator.generateCorrelationId()))

                .submissionKey(submission.submissionKey())
                .submissionScope(submissionScope)
                .submissionHash(submissionHash)

                .build();
    }

    // =====================================================
    // BUILD STEP ENTITIES
    // =====================================================

    private List<JobStepEntity> buildSteps(
            String jobId,
            JobDefinition definition) {

        List<JobStepEntity> entities = new ArrayList<>();

        int stepOrder = 1;

        for (JobStepDefinition step : definition.steps()) {

            // Preserve the original retry policy.
            // Runtime configuration controls retry execution.

            JobRetryPolicy retryPolicy =
                    step.retryPolicy() == null
                            ? JobRetryPolicy.defaults()
                            : step.retryPolicy();

            JobStepEntity entity = JobStepEntity.builder()

                    .jobId(jobId)
                    .stepName(step.stepName())
                    .displayName(step.displayName())
                    .stepOrder(stepOrder++)

                    .status(JobStepStatus.PENDING)

                    .attemptCount(0)
                    .retryCount(0)
                    .pollCount(0)

                    .maxAttempts(retryPolicy.maxAttempts())

                    .timeoutSeconds(Math.max(
                            1L,
                            step.timeout().toSeconds()))

                    .maxWaitingSeconds(Math.max(
                            1L,
                            step.maxWaitingDuration().toSeconds()))

                    .progressWeight(step.progressWeight())

                    .recoveryStrategy(step.recoveryStrategy())

                    .recoveryPending(false)
                    .recoveryCount(0)

                    .retryPolicy(toRetryPolicyMap(retryPolicy))

                    .idempotencyKey(
                            jobId + ":" + step.stepName())

                    .inputPayload(new HashMap<>())
                    .outputPayload(new HashMap<>())

                    .build();

            entities.add(entity);
        }

        return entities;
    }

    // =====================================================
    // SSE EVENTS
    // =====================================================

    private void publishSubmissionEvents(JobEntity job) {

        try {

            sseEventPublisher.publishJob(
                    JobSseEventType.JOB_SUBMITTED,
                    job);

            sseEventPublisher.publishQueueUpdated(job);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish submission SSE events: jobId={}",
                    job.getJobId(),
                    exception);
        }
    }

    // =====================================================
    // RETRY POLICY
    // =====================================================

    private Map<String, Object> toRetryPolicyMap(
            JobRetryPolicy policy) {

        Map<String, Object> result = new HashMap<>();

        result.put("maxAttempts", policy.maxAttempts());

        result.put(
                "initialDelayMs",
                policy.initialDelay().toMillis());

        result.put(
                "maxDelayMs",
                policy.maxDelay().toMillis());

        result.put("multiplier", policy.multiplier());

        result.put("jitter", policy.jitter());

        return result;
    }

    // =====================================================
    // UTILITIES
    // =====================================================

    private String defaultIfBlank(
            String value,
            String defaultValue) {

        return value == null || value.isBlank()
                ? defaultValue
                : value;
    }
}