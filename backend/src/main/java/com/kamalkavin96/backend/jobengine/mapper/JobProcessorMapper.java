package com.kamalkavin96.backend.jobengine.mapper;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.concurrency.ActiveJobExecution;
import com.kamalkavin96.backend.jobengine.dto.response.JobActiveExecutionResponse;
import com.kamalkavin96.backend.jobengine.dto.response.JobProcessorResponse;
import com.kamalkavin96.backend.jobengine.entity.JobProcessorEntity;

@Component
public class JobProcessorMapper {

    public JobProcessorResponse toResponse(
            JobProcessorEntity processor,
            String currentProcessorId,
            boolean acceptingJobs) {

        boolean currentInstance = Objects.equals(
                processor.getProcessorId(),
                currentProcessorId);

        return JobProcessorResponse.builder()

                .processorId(processor.getProcessorId())
                .processorName(processor.getProcessorName())

                .hostname(processor.getHostname())
                .ipAddress(processor.getIpAddress())
                .processId(processor.getProcessId())

                .applicationVersion(
                        processor.getApplicationVersion())

                .javaVersion(processor.getJavaVersion())

                .status(processor.getStatus())

                .currentInstance(currentInstance)

                .acceptingJobs(
                        currentInstance && acceptingJobs)

                .consumerConcurrency(
                        processor.getConsumerConcurrency())

                .maxConcurrentExecutions(
                        processor.getMaxConcurrentExecutions())

                .activeExecutions(
                        processor.getActiveExecutions())

                .completedExecutions(
                        processor.getCompletedExecutions())

                .failedExecutions(
                        processor.getFailedExecutions())

                .startedAt(processor.getStartedAt())

                .lastHeartbeatAt(
                        processor.getLastHeartbeatAt())

                .stoppedAt(processor.getStoppedAt())

                .uptimeSeconds(
                        calculateUptime(
                                processor.getStartedAt(),
                                processor.getStoppedAt()))

                .metadata(processor.getMetadata())

                .build();
    }

    public JobActiveExecutionResponse toActiveExecution(
            ActiveJobExecution execution) {

        var claim = execution.claim();

        Thread thread = execution.executionThread();

        Instant now = Instant.now();

        Long remainingMs = claim.deadline() == null

                ? null

                : Math.max(
                        0L,
                        Duration.between(
                                now,
                                claim.deadline()).toMillis());

        boolean deadlineExceeded = claim.deadline() != null
                && !now.isBefore(claim.deadline());

        return JobActiveExecutionResponse.builder()

                .jobId(claim.jobId())
                .jobType(claim.jobType())
                .jobVersion(claim.jobVersion())

                .provider(claim.provider())
                .accountId(claim.accountId())

                .resourceId(claim.resourceId())
                .resourceName(claim.resourceName())

                .stepName(claim.stepName())
                .stepOrder(claim.stepOrder())
                .attemptNumber(claim.attemptNumber())

                .processorId(claim.processorId())
                .fencingToken(claim.fencingToken())

                .recoveryStrategy(
                        claim.recoveryStrategy())

                .recovering(claim.recovering())

                .timeoutSeconds(claim.timeoutSeconds())

                .startedAt(claim.startedAt())
                .registeredAt(execution.registeredAt())
                .deadline(claim.deadline())

                .elapsedMs(
                        calculateElapsed(
                                claim.startedAt(),
                                now))

                .remainingMs(remainingMs)

                .deadlineExceeded(deadlineExceeded)

                .threadName(thread.getName())
                .virtualThread(thread.isVirtual())
                .threadInterrupted(thread.isInterrupted())
                .threadState(thread.getState().name())

                .build();
    }

    private Long calculateUptime(
            Instant startedAt,
            Instant stoppedAt) {

        if (startedAt == null) {
            return null;
        }

        Instant end = stoppedAt == null
                ? Instant.now()
                : stoppedAt;

        return Math.max(
                0L,
                Duration.between(
                        startedAt,
                        end).toSeconds());
    }

    private long calculateElapsed(
            Instant startedAt,
            Instant now) {

        if (startedAt == null) {
            return 0L;
        }

        return Math.max(
                0L,
                Duration.between(
                        startedAt,
                        now).toMillis());
    }
}