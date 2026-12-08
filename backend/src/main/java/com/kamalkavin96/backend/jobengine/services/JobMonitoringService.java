package com.kamalkavin96.backend.jobengine.services;

import com.kamalkavin96.backend.jobengine.dto.response.*;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobMonitoringService {

    private static final int MAX_PAGE_SIZE = 100;

    private static final Set<JobStatus> QUEUE_STATUSES = Set.of(
            JobStatus.QUEUED,
            JobStatus.WAITING,
            JobStatus.RETRY_SCHEDULED);

    private final JobRepository jobRepository;

    private final JobEngineProperties properties;

    // =====================================================
    // OVERALL STATISTICS
    // =====================================================

    public JobStatisticsResponse getStatistics() {

        Map<JobStatus, Long> counts = loadStatusCounts();

        long total = totalCount(counts);

        long completed = count(counts, JobStatus.COMPLETED);

        long failed = count(counts, JobStatus.FAILED);

        long cancelled = count(counts, JobStatus.CANCELLED);

        long terminal = completed + failed + cancelled;

        return JobStatisticsResponse.builder()

                .totalJobs(total)

                .queuedJobs(count(counts, JobStatus.QUEUED))

                .runningJobs(count(counts, JobStatus.RUNNING))

                .waitingJobs(count(counts, JobStatus.WAITING))

                .retryScheduledJobs(
                        count(counts, JobStatus.RETRY_SCHEDULED))

                .pauseRequestedJobs(
                        count(counts, JobStatus.PAUSE_REQUESTED))

                .pausedJobs(count(counts, JobStatus.PAUSED))

                .cancelRequestedJobs(
                        count(counts, JobStatus.CANCEL_REQUESTED))

                .completedJobs(completed)

                .failedJobs(failed)

                .cancelledJobs(cancelled)

                .recoveryRequiredJobs(
                        count(counts, JobStatus.RECOVERY_REQUIRED))

                .activeJobs(total - terminal)

                .terminalJobs(terminal)

                .successRate(calculateSuccessRate(completed, failed))

                .statusCounts(Map.copyOf(counts))

                .generatedAt(Instant.now())

                .build();
    }

    // =====================================================
    // PROVIDER STATISTICS
    // =====================================================

    public List<JobProviderStatisticsResponse> getProviderStatistics() {

        Map<String, Map<JobStatus, Long>> providerCounts = new TreeMap<>();

        // Include configured providers even if they have no jobs.

        properties.getProviders().keySet().forEach(provider -> providerCounts.put(provider, emptyStatusCounts()));

        // Include providers with historical jobs.

        for (Object[] row : jobRepository.countJobsGroupedByProviderAndStatus()) {

            String provider = (String) row[0];

            JobStatus status = (JobStatus) row[1];

            long total = ((Number) row[2]).longValue();

            providerCounts
                    .computeIfAbsent(
                            provider,
                            key -> emptyStatusCounts())
                    .put(status, total);
        }

        return providerCounts.entrySet()
                .stream()
                .map(entry -> buildProviderStatistics(
                        entry.getKey(),
                        entry.getValue()))
                .toList();
    }

    private JobProviderStatisticsResponse buildProviderStatistics(
            String provider,
            Map<JobStatus, Long> counts) {

        JobEngineProperties.Provider config = properties.getProviders().get(provider);

        long completed = count(counts, JobStatus.COMPLETED);

        long failed = count(counts, JobStatus.FAILED);

        return JobProviderStatisticsResponse.builder()

                .provider(provider)

                .configured(config != null)

                .enabled(config != null && config.isEnabled())

                .maxConcurrentExecutions(
                        config == null
                                ? 0
                                : config.getMaxConcurrentExecutions())

                .totalJobs(totalCount(counts))

                .queuedJobs(count(counts, JobStatus.QUEUED))

                .runningJobs(count(counts, JobStatus.RUNNING))

                .waitingJobs(count(counts, JobStatus.WAITING))

                .retryScheduledJobs(
                        count(counts, JobStatus.RETRY_SCHEDULED))

                .pausedJobs(count(counts, JobStatus.PAUSED))

                .completedJobs(completed)

                .failedJobs(failed)

                .cancelledJobs(count(counts, JobStatus.CANCELLED))

                .recoveryRequiredJobs(
                        count(counts, JobStatus.RECOVERY_REQUIRED))

                .successRate(calculateSuccessRate(completed, failed))

                .statusCounts(Map.copyOf(counts))

                .build();
    }

    // =====================================================
    // EXECUTION QUEUE
    // =====================================================

    public JobQueueResponse getQueue(
            String provider,
            JobStatus status,
            boolean dueOnly,
            int page,
            int size) {

        validatePagination(page, size);

        validateQueueStatus(status);

        String normalizedProvider = normalizeProvider(provider);

        Collection<JobStatus> statuses = status == null
                ? QUEUE_STATUSES
                : Set.of(status);

        Instant now = Instant.now();

        Page<JobEntity> result = jobRepository.findQueueJobs(

                statuses,

                normalizedProvider,

                dueOnly,

                now,

                PageRequest.of(page, size));

        List<JobQueueItemResponse> content = result.getContent()
                .stream()
                .map(job -> toQueueItem(job, now))
                .toList();

        return JobQueueResponse.builder()

                .content(content)

                .page(result.getNumber())

                .size(result.getSize())

                .numberOfElements(result.getNumberOfElements())

                .totalElements(result.getTotalElements())

                .totalPages(result.getTotalPages())

                .first(result.isFirst())

                .last(result.isLast())

                .hasNext(result.hasNext())

                .hasPrevious(result.hasPrevious())

                .generatedAt(now)

                .build();
    }

    // =====================================================
    // QUEUE SUMMARY
    // =====================================================

    public JobQueueSummaryResponse getQueueSummary() {

        Instant now = Instant.now();

        Map<JobStatus, Long> counts = loadStatusCounts();

        long queued = count(counts, JobStatus.QUEUED);

        long waiting = count(counts, JobStatus.WAITING);

        long retryScheduled = count(counts, JobStatus.RETRY_SCHEDULED);

        long due = jobRepository.countDueQueueJobs(
                QUEUE_STATUSES,
                now);

        long scheduled = jobRepository.countScheduledQueueJobs(
                QUEUE_STATUSES,
                now);

        long unscheduled = jobRepository.countUnscheduledQueueJobs(
                QUEUE_STATUSES);

        Instant oldestDueAt = jobRepository.findOldestDueExecutionAt(
                QUEUE_STATUSES,
                now);

        Instant nextScheduledAt = jobRepository.findNextScheduledExecutionAt(
                QUEUE_STATUSES,
                now);

        return JobQueueSummaryResponse.builder()

                .totalPendingJobs(
                        queued + waiting + retryScheduled)

                .queuedJobs(queued)

                .waitingJobs(waiting)

                .retryScheduledJobs(retryScheduled)

                .dueJobs(due)

                .scheduledJobs(scheduled)

                .unscheduledJobs(unscheduled)

                .runningJobs(count(counts, JobStatus.RUNNING))

                .pausedJobs(count(counts, JobStatus.PAUSED))

                .recoveryRequiredJobs(
                        count(counts, JobStatus.RECOVERY_REQUIRED))

                .oldestDueAt(oldestDueAt)

                .oldestDueAgeSeconds(
                        calculateAgeSeconds(oldestDueAt, now))

                .nextScheduledExecutionAt(nextScheduledAt)

                .generatedAt(now)

                .build();
    }

    // =====================================================
    // QUEUE MAPPER
    // =====================================================

    private JobQueueItemResponse toQueueItem(
            JobEntity job,
            Instant now) {

        Instant nextExecutionAt = job.getNextExecutionAt();

        boolean dueForExecution = nextExecutionAt != null
                && !nextExecutionAt.isAfter(now);

        return JobQueueItemResponse.builder()

                .jobId(job.getJobId())

                .jobType(job.getJobType())

                .jobVersion(job.getJobVersion())

                .jobName(job.getJobName())

                .provider(job.getProvider())

                .accountId(job.getAccountId())

                .resourceId(job.getResourceId())

                .resourceName(job.getResourceName())

                .status(job.getStatus())

                .priority(job.getPriority())

                .priorityWeight(job.getPriorityWeight())

                .progress(job.getProgress())

                .totalSteps(job.getTotalSteps())

                .completedSteps(job.getCompletedSteps())

                .currentStep(job.getCurrentStep())

                .retryCount(job.getRetryCount())

                .maxRetries(job.getMaxRetries())

                .createdAt(job.getCreatedAt())

                .nextExecutionAt(nextExecutionAt)

                .ageSeconds(
                        calculateAgeSeconds(job.getCreatedAt(), now))

                .dueForExecution(dueForExecution)

                .providerEnabled(
                        isProviderEnabled(job.getProvider()))

                .build();
    }

    // =====================================================
    // STATISTICS HELPERS
    // =====================================================

    private Map<JobStatus, Long> loadStatusCounts() {

        Map<JobStatus, Long> counts = emptyStatusCounts();

        for (Object[] row : jobRepository.countJobsGroupedByStatus()) {

            JobStatus status = (JobStatus) row[0];

            long total = ((Number) row[1]).longValue();

            counts.put(status, total);
        }

        return counts;
    }

    private Map<JobStatus, Long> emptyStatusCounts() {

        Map<JobStatus, Long> counts = new EnumMap<>(JobStatus.class);

        for (JobStatus status : JobStatus.values()) {

            counts.put(status, 0L);
        }

        return counts;
    }

    private long count(
            Map<JobStatus, Long> counts,
            JobStatus status) {

        return counts.getOrDefault(status, 0L);
    }

    private long totalCount(Map<JobStatus, Long> counts) {

        return counts.values()
                .stream()
                .mapToLong(Long::longValue)
                .sum();
    }

    private double calculateSuccessRate(
            long completed,
            long failed) {

        long total = completed + failed;

        if (total == 0) {
            return 0.0;
        }

        double rate = completed * 100.0 / total;

        return Math.round(rate * 100.0) / 100.0;
    }

    private long calculateAgeSeconds(
            Instant timestamp,
            Instant now) {

        if (timestamp == null) {
            return 0;
        }

        return Math.max(
                0,
                Duration.between(timestamp, now).toSeconds());
    }

    private boolean isProviderEnabled(String provider) {

        JobEngineProperties.Provider config = properties.getProviders().get(provider);

        return config != null && config.isEnabled();
    }

    private String normalizeProvider(String provider) {

        if (provider == null || provider.isBlank()) {
            return null;
        }

        return provider.trim().toLowerCase(Locale.ROOT);
    }

    // =====================================================
    // VALIDATION
    // =====================================================

    private void validatePagination(int page, int size) {

        if (page < 0) {

            throw new JobEngineException(
                    "INVALID_PAGE",
                    "Page number must be greater than or equal to zero");
        }

        if (size < 1 || size > MAX_PAGE_SIZE) {

            throw new JobEngineException(
                    "INVALID_PAGE_SIZE",
                    "Page size must be between 1 and " + MAX_PAGE_SIZE);
        }
    }

    private void validateQueueStatus(JobStatus status) {

        if (status != null && !QUEUE_STATUSES.contains(status)) {

            throw new JobEngineException(
                    "INVALID_QUEUE_STATUS",
                    "Queue status must be QUEUED, WAITING or RETRY_SCHEDULED");
        }
    }
}