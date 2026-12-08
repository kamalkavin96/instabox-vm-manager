package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.jobengine.concurrency.JobConcurrencyManager;
import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.entity.JobProcessorEntity;
import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;
import com.kamalkavin96.backend.jobengine.mapper.JobProcessorMapper;
import com.kamalkavin96.backend.jobengine.processor.CentralJobProcessor;
import com.kamalkavin96.backend.jobengine.processor.JobDispatchSignal;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobProcessorManagementService {

        private final JobProcessorService processorService;
        private final CentralJobProcessor centralProcessor;
        private final JobConcurrencyManager concurrencyManager;
        private final JobDispatchSignal dispatchSignal;
        private final JobRuntimeConfiguration runtimeConfiguration;
        private final JobProcessorMapper mapper;

        // =====================================================
        // CURRENT PROCESSOR
        // =====================================================

        public JobProcessorResponse getCurrentProcessor() {

                JobProcessorEntity processor = processorService.getCurrentProcessor();

                return mapper.toResponse(
                                processor,
                                processorService.getProcessorId(),
                                centralProcessor.isAcceptingJobs());
        }

        // =====================================================
        // ALL PROCESSOR INSTANCES
        // =====================================================

        public List<JobProcessorResponse> getProcessors() {

                String currentProcessorId = processorService.getProcessorId();

                boolean acceptingJobs = centralProcessor.isAcceptingJobs();

                return processorService.getAllProcessors()
                                .stream()
                                .sorted(
                                                Comparator.comparing(
                                                                JobProcessorEntity::getStartedAt,
                                                                Comparator.nullsLast(
                                                                                Comparator.reverseOrder())))
                                .map(processor -> mapper.toResponse(
                                                processor,
                                                currentProcessorId,
                                                acceptingJobs))
                                .toList();
        }

        // =====================================================
        // PROCESSOR METRICS
        // =====================================================

        public JobProcessorMetricsResponse getMetrics() {

                JobProcessorEntity processor = processorService.getCurrentProcessor();

                int maxExecutions = runtimeConfiguration.getMaxConcurrentExecutions();

                int activeExecutions = concurrencyManager.getActiveExecutions();

                int availableExecutions = Math.max(0, maxExecutions - activeExecutions);

                long completedExecutions = Objects.requireNonNullElse(
                                processor.getCompletedExecutions(),
                                0L);

                long failedExecutions = Objects.requireNonNullElse(
                                processor.getFailedExecutions(),
                                0L);

                long totalExecutions = completedExecutions + failedExecutions;

                return JobProcessorMetricsResponse.builder()
                                .processorId(processor.getProcessorId())
                                .status(processor.getStatus())
                                .ready(processorService.isReady())
                                .acceptingJobs(centralProcessor.isAcceptingJobs())
                                .shuttingDown(centralProcessor.isShuttingDown())
                                .maxConcurrentExecutions(maxExecutions)
                                .activeExecutions(activeExecutions)
                                .availableExecutions(availableExecutions)
                                .utilizationPercentage(
                                                percentage(activeExecutions, maxExecutions))
                                .completedExecutions(completedExecutions)
                                .failedExecutions(failedExecutions)
                                .totalExecutions(totalExecutions)
                                .successRate(
                                                percentage(completedExecutions, totalExecutions))
                                .totalDispatchSignals(
                                                dispatchSignal.getTotalSignals())
                                .dispatchRequested(
                                                dispatchSignal.isDispatchRequested())
                                .lastDispatchSignalAt(
                                                dispatchSignal.getLastSignalAt())
                                .providerExecutions(
                                                concurrencyManager.getProviderExecutions())
                                .timestamp(Instant.now())
                                .build();
        }

        // =====================================================
        // ACTIVE EXECUTIONS
        // =====================================================

        public List<JobActiveExecutionResponse> getActiveExecutions() {

                return centralProcessor.getActiveJobs()
                                .stream()
                                .map(mapper::toActiveExecution)
                                .sorted(
                                                Comparator.comparing(
                                                                JobActiveExecutionResponse::startedAt,
                                                                Comparator.nullsLast(
                                                                                Comparator.naturalOrder())))
                                .toList();
        }

        // =====================================================
        // PROVIDER CONCURRENCY
        // =====================================================

        public List<JobProviderConcurrencyResponse> getProviderConcurrency() {

                return runtimeConfiguration.getProviders()
                                .entrySet()
                                .stream()
                                .map(entry -> {

                                        String providerName = entry.getKey();

                                        var provider = entry.getValue();

                                        boolean enabled = provider.enabled();

                                        int maxExecutions = provider.maxConcurrentExecutions();

                                        int activeExecutions = concurrencyManager
                                                        .getProviderActiveExecutions(providerName);

                                        int availableExecutions = Math.max(
                                                        0,
                                                        Math.min(
                                                                        maxExecutions - activeExecutions,
                                                                        concurrencyManager.getAvailableExecutions()));

                                        boolean acceptingJobs = centralProcessor.isAcceptingJobs()
                                                        && enabled
                                                        && availableExecutions > 0;

                                        return JobProviderConcurrencyResponse.builder()
                                                        .provider(providerName)
                                                        .enabled(enabled)
                                                        .maxConcurrentExecutions(maxExecutions)
                                                        .activeExecutions(activeExecutions)
                                                        .availableExecutions(availableExecutions)
                                                        .utilizationPercentage(
                                                                        percentage(activeExecutions, maxExecutions))
                                                        .acceptingJobs(acceptingJobs)
                                                        .build();
                                })
                                .sorted(
                                                Comparator.comparing(
                                                                JobProviderConcurrencyResponse::provider))
                                .toList();
        }
        // =====================================================
        // PAUSE PROCESSOR
        // =====================================================

        public JobProcessorActionResponse pause() {

                JobProcessorStatus previousStatus = centralProcessor.pause();

                return buildActionResponse(
                                "PAUSE",
                                previousStatus,
                                "Processor paused. Active executions "
                                                + "will continue until completion.");
        }

        // =====================================================
        // RESUME PROCESSOR
        // =====================================================

        public JobProcessorActionResponse resume() {

                JobProcessorStatus previousStatus = centralProcessor.resume();

                return buildActionResponse(
                                "RESUME",
                                previousStatus,
                                "Processor resumed successfully");
        }

        // =====================================================
        // DRAIN PROCESSOR
        // =====================================================

        public JobProcessorActionResponse drain() {

                JobProcessorStatus previousStatus = centralProcessor.drain();

                return buildActionResponse(
                                "DRAIN",
                                previousStatus,
                                "Processor drain requested. Processor "
                                                + "will pause after active executions finish.");
        }

        // =====================================================
        // RESPONSE BUILDER
        // =====================================================

        private JobProcessorActionResponse buildActionResponse(
                        String action,
                        JobProcessorStatus previousStatus,
                        String message) {

                return JobProcessorActionResponse.builder()
                                .processorId(processorService.getProcessorId())
                                .action(action)
                                .previousStatus(previousStatus)
                                .currentStatus(processorService.getCurrentStatus())
                                .acceptingJobs(centralProcessor.isAcceptingJobs())
                                .activeExecutions(concurrencyManager.getActiveExecutions())
                                .message(message)
                                .timestamp(Instant.now())
                                .build();
        }

        // =====================================================
        // PERCENTAGE
        // =====================================================

        private double percentage(long value, long total) {

                if (total <= 0) {
                        return 0.0;
                }

                return Math.round(
                                ((double) value / total) * 10000.0) / 100.0;
        }
}