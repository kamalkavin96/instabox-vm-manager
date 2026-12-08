package com.kamalkavin96.backend.jobengine.services;

import java.net.InetAddress;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.concurrency.JobConcurrencyManager;
import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.entity.JobProcessorEntity;
import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobProcessorRepository;
import com.kamalkavin96.backend.jobengine.sse.JobSseEventPublisher;
import com.kamalkavin96.backend.jobengine.utils.JobIdGenerator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class JobProcessorService {

    private final JobProcessorRepository jobProcessorRepository;
    private final JobEngineProperties properties;
    private final JobRuntimeConfiguration runtimeConfiguration;
    private final JobConcurrencyManager concurrencyManager;
    private final JobSseEventPublisher sseEventPublisher;

    private final String processorId =
            JobIdGenerator.generateProcessorId();

    private volatile boolean ready = false;

    // =====================================================
    // REGISTER PROCESSOR
    // =====================================================

    @EventListener(ApplicationReadyEvent.class)
    public void register() {

        Instant now = Instant.now();

        String hostname = resolveHostname();

        JobProcessorEntity processor = JobProcessorEntity.builder()
                .processorId(processorId)
                .processorName("cloud-manager-" + hostname)
                .hostname(hostname)
                .ipAddress(resolveIpAddress())
                .processId(ProcessHandle.current().pid())
                .javaVersion(System.getProperty("java.version"))
                .status(
                        runtimeConfiguration.isProcessorEnabled()
                                ? JobProcessorStatus.RUNNING
                                : JobProcessorStatus.PAUSED)
                .consumerConcurrency(
                        runtimeConfiguration.getKafkaConcurrency())
                .maxConcurrentExecutions(
                        runtimeConfiguration.getMaxConcurrentExecutions())
                .activeExecutions(0)
                .completedExecutions(0L)
                .failedExecutions(0L)
                .metadata(new HashMap<>())
                .startedAt(now)
                .lastHeartbeatAt(now)
                .build();

        jobProcessorRepository.saveAndFlush(processor);

        ready = true;

        publishStatus(processor, null);

        log.info(
                "Central job processor registered: processorId={}",
                processorId);
    }

    // =====================================================
    // PROCESSOR HEARTBEAT
    // =====================================================

    @Transactional
    public void heartbeat() {

        jobProcessorRepository
                .findByProcessorIdForUpdate(processorId)
                .ifPresent(processor -> {

                    processor.setLastHeartbeatAt(Instant.now());

                    processor.setConsumerConcurrency(
                            runtimeConfiguration.getKafkaConcurrency());

                    processor.setActiveExecutions(
                            concurrencyManager.getActiveExecutions());

                    processor.setMaxConcurrentExecutions(
                            runtimeConfiguration
                                    .getMaxConcurrentExecutions());
                });
    }

    // =====================================================
    // PROCESSOR EXECUTION STATISTICS
    // =====================================================

    @Transactional
    public void recordExecution(boolean successful) {

        jobProcessorRepository
                .findByProcessorIdForUpdate(processorId)
                .ifPresent(processor -> {

                    if (successful) {

                        long completed =
                                processor.getCompletedExecutions() == null
                                        ? 0L
                                        : processor.getCompletedExecutions();

                        processor.setCompletedExecutions(completed + 1);

                    } else {

                        long failed =
                                processor.getFailedExecutions() == null
                                        ? 0L
                                        : processor.getFailedExecutions();

                        processor.setFailedExecutions(failed + 1);
                    }
                });
    }

    // =====================================================
    // UPDATE PROCESSOR STATUS
    // =====================================================

    @Transactional
    public void updateStatus(JobProcessorStatus status) {

        jobProcessorRepository
                .findByProcessorIdForUpdate(processorId)
                .ifPresent(processor -> {

                    Instant now = Instant.now();

                    JobProcessorStatus previousStatus =
                            processor.getStatus();

                    processor.setStatus(status);

                    processor.setLastHeartbeatAt(now);

                    if (status == JobProcessorStatus.STOPPED) {

                        processor.setStoppedAt(now);

                    } else if (status == JobProcessorStatus.RUNNING) {

                        processor.setStoppedAt(null);
                    }

                    if (previousStatus != status) {

                        publishStatus(processor, previousStatus);
                    }
                });
    }

    // =====================================================
    // FIND OFFLINE PROCESSORS
    // =====================================================

    @Transactional(readOnly = true)
    public List<String> findOfflineProcessorCandidates() {

        Instant cutoff = Instant.now().minus(
                properties.getRecovery()
                        .getProcessorOfflineThreshold());

        return jobProcessorRepository
                .findByStatusInAndLastHeartbeatAtBefore(
                        List.of(
                                JobProcessorStatus.STARTING,
                                JobProcessorStatus.RUNNING,
                                JobProcessorStatus.PAUSED,
                                JobProcessorStatus.DRAINING,
                                JobProcessorStatus.STOPPING),
                        cutoff)
                .stream()
                .map(JobProcessorEntity::getProcessorId)
                .toList();
    }

    // =====================================================
    // MARK PROCESSOR OFFLINE
    // =====================================================

    @Transactional
    public boolean markProcessorOffline(String processorId) {

        JobProcessorEntity processor = jobProcessorRepository
                .findByProcessorIdForUpdate(processorId)
                .orElse(null);

        if (processor == null) {
            return false;
        }

        if (processor.getStatus() == JobProcessorStatus.OFFLINE
                || processor.getStatus() == JobProcessorStatus.STOPPED) {

            return false;
        }

        Instant cutoff = Instant.now().minus(
                properties.getRecovery()
                        .getProcessorOfflineThreshold());

        if (processor.getLastHeartbeatAt() != null
                && processor.getLastHeartbeatAt().isAfter(cutoff)) {

            return false;
        }

        JobProcessorStatus previousStatus =
                processor.getStatus();

        processor.setStatus(JobProcessorStatus.OFFLINE);

        processor.setActiveExecutions(0);

        processor.setStoppedAt(Instant.now());

        jobProcessorRepository.save(processor);

        publishStatus(processor, previousStatus);

        return true;
    }

    // =====================================================
    // PUBLISH SSE STATUS EVENT
    // =====================================================

    private void publishStatus(
            JobProcessorEntity processor,
            JobProcessorStatus previousStatus) {

        sseEventPublisher.publish(

                JobSseEventType.PROCESSOR_STATUS_CHANGED,

                null,

                null,

                null,

                processor.getProcessorId(),

                Map.of(

                        "processorId",
                        processor.getProcessorId(),

                        "previousStatus",
                        previousStatus == null
                                ? "UNKNOWN"
                                : previousStatus.name(),

                        "currentStatus",
                        processor.getStatus().name()));
    }

    // =====================================================
    // CURRENT PROCESSOR
    // =====================================================

    @Transactional(readOnly = true)
    public JobProcessorEntity getCurrentProcessor() {

        return jobProcessorRepository
                .findByProcessorId(processorId)
                .orElseThrow(() -> new JobEngineException(
                        "PROCESSOR_NOT_REGISTERED",
                        "Current job processor is not registered"));
    }

    // =====================================================
    // ALL PROCESSORS
    // =====================================================

    @Transactional(readOnly = true)
    public List<JobProcessorEntity> getAllProcessors() {

        return jobProcessorRepository.findAll();
    }

    // =====================================================
    // CURRENT STATUS
    // =====================================================

    @Transactional(readOnly = true)
    public JobProcessorStatus getCurrentStatus() {

        return getCurrentProcessor().getStatus();
    }

    // =====================================================
    // PROCESSOR IDENTITY
    // =====================================================

    public String getProcessorId() {

        return processorId;
    }

    public boolean isReady() {

        return ready;
    }

    // =====================================================
    // HOSTNAME
    // =====================================================

    private String resolveHostname() {

        try {

            return InetAddress.getLocalHost().getHostName();

        } catch (Exception exception) {

            return "unknown-host";
        }
    }

    // =====================================================
    // IP ADDRESS
    // =====================================================

    private String resolveIpAddress() {

        try {

            return InetAddress.getLocalHost().getHostAddress();

        } catch (Exception exception) {

            return null;
        }
    }
}