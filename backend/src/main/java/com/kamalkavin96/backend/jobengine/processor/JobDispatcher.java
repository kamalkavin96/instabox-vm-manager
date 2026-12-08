package com.kamalkavin96.backend.jobengine.processor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.concurrency.JobConcurrencyManager;
import com.kamalkavin96.backend.jobengine.concurrency.JobExecutionPermit;
import com.kamalkavin96.backend.jobengine.configuration.JobRuntimeConfiguration;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;
import com.kamalkavin96.backend.jobengine.services.JobClaimService;
import com.kamalkavin96.backend.jobengine.services.JobProcessorService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobDispatcher {

    private static final List<JobStatus> EXECUTABLE_STATUSES = List.of(
            JobStatus.QUEUED,
            JobStatus.WAITING,
            JobStatus.RETRY_SCHEDULED);

    private final JobRepository jobRepository;
    private final JobClaimService claimService;
    private final JobProcessorService processorService;
    private final JobConcurrencyManager concurrencyManager;
    private final CentralJobProcessor centralProcessor;
    private final JobRuntimeConfiguration runtimeConfiguration;

    // =====================================================
    // DISPATCH EXECUTABLE JOBS
    // =====================================================

    public int dispatch() {

        if (!centralProcessor.isAcceptingJobs()
                || !concurrencyManager.hasAvailableCapacity()) {

            return 0;
        }

        List<JobEntity> candidates = findCandidates();

        int dispatched = 0;

        for (JobEntity job : candidates) {

            if (!centralProcessor.isAcceptingJobs()
                    || !concurrencyManager.hasAvailableCapacity()) {

                break;
            }

            if (centralProcessor.isActive(job.getJobId())) {
                continue;
            }

            var optionalPermit = concurrencyManager.tryAcquire(
                    job.getProvider());

            if (optionalPermit.isEmpty()) {
                continue;
            }

            JobExecutionPermit permit = optionalPermit.get();

            boolean handedOff = false;

            try {

                var claim = claimService.claim(
                        job.getJobId(),
                        processorService.getProcessorId());

                if (claim.isEmpty()) {
                    continue;
                }

                handedOff = centralProcessor.submit(
                        claim.get(),
                        permit);

                if (handedOff) {
                    dispatched++;
                }

            } catch (Exception exception) {

                log.error(
                        "Job dispatch failed: jobId={}",
                        job.getJobId(),
                        exception);

            } finally {

                if (!handedOff) {
                    permit.close();
                }
            }
        }

        return dispatched;
    }

    // =====================================================
    // FIND ELIGIBLE JOBS ACROSS PROVIDERS
    // =====================================================
    private List<JobEntity> findCandidates() {

        List<JobEntity> candidates = new ArrayList<>();

        Instant now = Instant.now();

        runtimeConfiguration.getProviders().forEach(
                (provider, config) -> {

                    if (!config.enabled()) {
                        return;
                    }

                    int available = Math.min(
                            concurrencyManager.getAvailableExecutions(),
                            config.maxConcurrentExecutions()
                                    - concurrencyManager
                                            .getProviderActiveExecutions(provider));

                    if (available <= 0) {
                        return;
                    }

                    List<String> jobIds = jobRepository.findExecutableJobIdsByProvider(
                            EXECUTABLE_STATUSES,
                            provider,
                            now,
                            PageRequest.of(
                                    0,
                                    Math.max(10, available * 2)));

                    for (String jobId : jobIds) {

                        jobRepository.findByJobId(jobId)
                                .ifPresent(candidates::add);
                    }
                });

        candidates.sort(
                Comparator.comparingInt(
                        (JobEntity job) -> job.getPriorityWeight())
                        .reversed()
                        .thenComparing(JobEntity::getCreatedAt)
                        .thenComparing(JobEntity::getId));

        return candidates;
    }
}