package com.kamalkavin96.backend.jobengine.services;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobHandler;
import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.dto.response.JobSubmissionResponse;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.exception.JobConflictException;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.mapper.JobMapper;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.registry.JobHandlerRegistry;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;
import com.kamalkavin96.backend.jobengine.utils.JobPayloadUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.ObjectMapper;

import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobSubmissionService {

        private final JobHandlerRegistry registry;
        private final JobRepository jobRepository;
        private final JobSubmissionPersistenceService persistenceService;
        private final JobResourceLockService resourceLockService;
        private final JobEngineProperties properties;
        private final JobRuntimeConfiguration runtimeConfiguration;
        private final ObjectMapper objectMapper;

        // =====================================================
        // SUBMIT JOB
        // =====================================================

        @Transactional(propagation = Propagation.NEVER)
        public JobSubmissionResponse submit(JobSubmission submission) {

                validateEngine();

                validateSubmission(submission);

                JobDefinition definition = registry.resolveDefinition(
                                submission.jobType(),
                                submission.jobVersion());

                validateProviderIdentity(submission, definition);

                String submissionScope = null;
                String submissionHash = null;

                // =================================================
                // IDEMPOTENCY VALIDATION
                // =================================================

                if (submission.submissionKey() != null) {

                        submissionScope = JobPayloadUtils.generateSubmissionScope(
                                        objectMapper,
                                        submission,
                                        definition);

                        var existing = jobRepository
                                        .findBySubmissionScopeAndSubmissionKey(
                                                        submissionScope,
                                                        submission.submissionKey());

                        if (existing.isPresent()) {

                                JobEntity existingJob = existing.get();

                                JobDefinition originalDefinition = submission.jobVersion() == null
                                                ? registry.getDefinition(
                                                                existingJob.getJobType(),
                                                                existingJob.getJobVersion())
                                                : definition;

                                String originalHash = JobPayloadUtils.generateSubmissionHash(
                                                objectMapper,
                                                submission,
                                                originalDefinition);

                                return handleExistingJob(
                                                existingJob,
                                                originalHash);
                        }

                        submissionHash = JobPayloadUtils.generateSubmissionHash(
                                        objectMapper,
                                        submission,
                                        definition);
                }

                validateDefinition(definition);

                validateProvider(definition.provider());

                validateResourceLock(submission, definition);

                JobHandler handler = registry.getHandler(
                                definition.jobType(),
                                definition.version());

                handler.validateSubmission(submission);

                // =================================================
                // PERSIST JOB
                // =================================================

                try {

                        JobEntity job = persistenceService.persist(
                                        submission,
                                        definition,
                                        submissionScope,
                                        submissionHash);

                        log.info(
                                        "Job submission accepted: jobId={}, type={}, provider={}",
                                        job.getJobId(),
                                        job.getJobType(),
                                        job.getProvider());

                        return JobMapper.toSubmissionResponse(
                                        job,
                                        "Job submission accepted");

                } catch (DataIntegrityViolationException exception) {

                        // Persistence transaction has already rolled back.

                        if (submission.submissionKey() != null) {

                                var existing = jobRepository
                                                .findBySubmissionScopeAndSubmissionKey(
                                                                submissionScope,
                                                                submission.submissionKey());

                                if (existing.isPresent()) {

                                        JobEntity existingJob = existing.get();

                                        JobDefinition originalDefinition = submission.jobVersion() == null
                                                        ? registry.getDefinition(
                                                                        existingJob.getJobType(),
                                                                        existingJob.getJobVersion())
                                                        : definition;

                                        String originalHash = JobPayloadUtils.generateSubmissionHash(
                                                        objectMapper,
                                                        submission,
                                                        originalDefinition);

                                        return handleExistingJob(
                                                        existingJob,
                                                        originalHash);
                                }
                        }

                        if (definition.resourceLockRequired()) {

                                var owner = resourceLockService.findOwner(
                                                submission.resourceLockKey());

                                if (owner.isPresent()) {

                                        throw new JobConflictException(
                                                        "Resource is already locked by job: "
                                                                        + owner.get());
                                }
                        }

                        throw exception;
                }
        }

        // =====================================================
        // EXISTING JOB
        // =====================================================

        private JobSubmissionResponse handleExistingJob(
                        JobEntity existingJob,
                        String submissionHash) {

                if (!Objects.equals(
                                submissionHash,
                                existingJob.getSubmissionHash())) {

                        throw new JobConflictException(
                                        "Idempotency key already used "
                                                        + "with a different request");
                }

                log.info(
                                "Returning existing job: jobId={}",
                                existingJob.getJobId());

                return JobMapper.toSubmissionResponse(
                                existingJob,
                                "Existing job returned for idempotent request");
        }

        // =====================================================
        // ENGINE VALIDATION
        // =====================================================

        private void validateEngine() {

                if (!properties.isEnabled()) {

                        throw new JobEngineException(
                                        "JOB_ENGINE_DISABLED",
                                        "Central Job Engine is disabled");
                }
        }

        // =====================================================
        // SUBMISSION VALIDATION
        // =====================================================

        private void validateSubmission(JobSubmission submission) {

                if (submission == null) {

                        throw new JobEngineException(
                                        "INVALID_SUBMISSION",
                                        "Job submission is required");
                }

                if (submission.createdBy() == null
                                || submission.createdBy().isBlank()) {

                        throw new JobEngineException(
                                        "JOB_CREATOR_REQUIRED",
                                        "Job creator is required");
                }

                if (submission.submissionKey() != null
                                && (submission.submissionKey().isBlank()
                                                || submission.submissionKey().length() > 100)) {

                        throw new JobEngineException(
                                        "INVALID_IDEMPOTENCY_KEY",
                                        "Idempotency key must contain 1 to 100 characters");
                }

                if (submission.resourceLockKey() != null
                                && submission.resourceLockKey().length() > 255) {

                        throw new JobEngineException(
                                        "INVALID_RESOURCE_LOCK_KEY",
                                        "Resource lock key exceeds 255 characters");
                }
        }

        // =====================================================
        // PROVIDER IDENTITY
        // =====================================================

        private void validateProviderIdentity(
                        JobSubmission submission,
                        JobDefinition definition) {

                if (submission.provider() != null
                                && !definition.provider().equals(submission.provider())) {

                        throw new JobEngineException(
                                        "PROVIDER_MISMATCH",
                                        "Submission provider does not match job definition");
                }
        }

        // =====================================================
        // DEFINITION VALIDATION
        // =====================================================

        private void validateDefinition(JobDefinition definition) {

                if (!definition.enabled()) {

                        throw new JobEngineException(
                                        "JOB_TYPE_DISABLED",
                                        "Job type is disabled: " + definition.jobType());
                }

                if (!definition.isSupportedExecutionType()) {

                        throw new JobEngineException(
                                        "UNSUPPORTED_EXECUTION_TYPE",
                                        "Execution type is not supported: "
                                                        + definition.executionType());
                }
        }

        // =====================================================
        // DYNAMIC PROVIDER VALIDATION
        // =====================================================

        private void validateProvider(String provider) {

                var config = runtimeConfiguration
                                .getProviders()
                                .get(provider);

                if (config == null) {

                        throw new JobEngineException(
                                        "PROVIDER_NOT_CONFIGURED",
                                        "Provider is not configured: " + provider);
                }

                if (!config.enabled()) {

                        throw new JobEngineException(
                                        "PROVIDER_DISABLED",
                                        "Job processing is disabled for provider: " + provider);
                }
        }

        // =====================================================
        // RESOURCE LOCK VALIDATION
        // =====================================================

        private void validateResourceLock(
                        JobSubmission submission,
                        JobDefinition definition) {

                if (!definition.resourceLockRequired()) {
                        return;
                }

                if (submission.resourceLockKey() == null
                                || submission.resourceLockKey().isBlank()) {

                        throw new JobEngineException(
                                        "RESOURCE_LOCK_REQUIRED",
                                        "Resource lock key is required for job type: "
                                                        + definition.jobType());
                }
        }
}