package com.kamalkavin96.backend.jobengine.services;

import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobLeaseStatus;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class JobExecutionLeaseService {

    private final JobRepository jobRepository;

    private final JobEngineProperties properties;

    @Transactional
    public JobLeaseStatus renewLease(
            JobExecutionClaim claim) {

        JobEntity job = jobRepository
                .findByJobIdForUpdate(claim.jobId())
                .orElse(null);

        if (job == null) {
            return JobLeaseStatus.JOB_NOT_FOUND;
        }

        if (job.getStatus() != JobStatus.RUNNING) {

            if (Objects.equals(
                    job.getFencingToken(),
                    claim.fencingToken()) && job.getProcessorId() == null) {

                return JobLeaseStatus.RELEASED;
            }

            return JobLeaseStatus.OWNERSHIP_LOST;
        }

        if (!Objects.equals(
                job.getProcessorId(),
                claim.processorId())) {

            return JobLeaseStatus.OWNERSHIP_LOST;
        }

        if (!Objects.equals(
                job.getFencingToken(),
                claim.fencingToken())) {

            return JobLeaseStatus.OWNERSHIP_LOST;
        }

        if (!Objects.equals(
                job.getCurrentStep(),
                claim.stepName())) {

            return JobLeaseStatus.OWNERSHIP_LOST;
        }

        Instant now = Instant.now();

        if (job.getLeaseUntil() == null
                || !job.getLeaseUntil().isAfter(now)) {

            return JobLeaseStatus.EXPIRED;
        }

        job.setLastHeartbeatAt(now);

        job.setLeaseUntil(
                now.plus(
                        properties.getProcessor()
                                .getLeaseDuration()));

        jobRepository.save(job);

        return JobLeaseStatus.RENEWED;
    }
}