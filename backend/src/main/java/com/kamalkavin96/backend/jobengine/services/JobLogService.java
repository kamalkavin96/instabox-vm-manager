package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.kamalkavin96.backend.jobengine.core.JobLogger;
import com.kamalkavin96.backend.jobengine.entity.JobLogEntity;
import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.repository.JobLogRepository;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.utils.JobPayloadUtils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobLogService {

    private final JobLogRepository jobLogRepository;
    private final JobSseEventPublisher sseEventPublisher;
    private final TransactionTemplate transactionTemplate;

    // =====================================================
    // PERSIST JOB LOG
    // =====================================================

    @Transactional
    public void log(
            String jobId,
            String stepName,
            String processorId,
            Integer attemptNumber,
            JobLogLevel level,
            String message,
            Map<String, Object> metadata) {

        JobLogEntity entity = JobLogEntity.builder()

                .jobId(jobId)
                .stepName(stepName)
                .processorId(processorId)
                .attemptNumber(attemptNumber)

                .logLevel(level)

                .message(truncate(message, 8000))

                .metadata(
                        JobPayloadUtils.mutableCopy(metadata))

                .loggedAt(Instant.now())

                .build();

        JobLogEntity savedLog =
                jobLogRepository.save(entity);

        publishLogEvent(savedLog);
    }

    // =====================================================
    // INFO LOG
    // =====================================================

    @Transactional
    public void info(
            String jobId,
            String message) {

        log(
                jobId,
                null,
                null,
                null,
                JobLogLevel.INFO,
                message,
                Map.of());
    }

    // =====================================================
    // WARNING LOG
    // =====================================================

    @Transactional
    public void warn(
            String jobId,
            String message) {

        log(
                jobId,
                null,
                null,
                null,
                JobLogLevel.WARN,
                message,
                Map.of());
    }

    // =====================================================
    // ERROR LOG
    // =====================================================

    @Transactional
    public void error(
            String jobId,
            String message) {

        log(
                jobId,
                null,
                null,
                null,
                JobLogLevel.ERROR,
                message,
                Map.of());
    }

    // =====================================================
    // CREATE EXECUTION LOGGER
    // =====================================================

    public JobLogger createLogger(
            String jobId,
            String stepName,
            String processorId,
            Integer attemptNumber) {

        return (level, message, metadata) ->

                transactionTemplate.executeWithoutResult(status ->

                        log(
                                jobId,
                                stepName,
                                processorId,
                                attemptNumber,
                                level,
                                message,
                                metadata));
    }

    // =====================================================
    // SSE LOG EVENT
    // =====================================================

    private void publishLogEvent(JobLogEntity entity) {

        try {

            Map<String, Object> payload = new HashMap<>();

            payload.put("logId", entity.getId());

            payload.put("jobId", entity.getJobId());

            payload.put("stepName", entity.getStepName());

            payload.put("processorId", entity.getProcessorId());

            payload.put(
                    "attemptNumber",
                    entity.getAttemptNumber());

            payload.put(
                    "level",
                    entity.getLogLevel() == null
                            ? null
                            : entity.getLogLevel().name());

            payload.put(
                    "loggedAt",
                    entity.getLoggedAt() == null
                            ? null
                            : entity.getLoggedAt().toString());

            payload.put("refreshRequired", true);

            // Do not broadcast raw log messages or metadata.
            // The frontend can retrieve them through the logs API.

            sseEventPublisher.publish(
                    JobSseEventType.JOB_LOG_ADDED,
                    entity.getJobId(),
                    null,
                    entity.getStepName(),
                    entity.getProcessorId(),
                    payload);

        } catch (RuntimeException exception) {

            log.warn(
                    "Unable to publish log SSE event: jobId={}, step={}",
                    entity.getJobId(),
                    entity.getStepName(),
                    exception);
        }
    }

    // =====================================================
    // UTILITIES
    // =====================================================

    private String truncate(
            String message,
            int maxLength) {

        if (message == null) {
            return "";
        }

        return message.length() <= maxLength
                ? message
                : message.substring(0, maxLength);
    }
}