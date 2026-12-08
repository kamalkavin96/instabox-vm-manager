package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobAttemptEntity;
import com.kamalkavin96.backend.jobengine.enums.JobAttemptStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobAttemptRepository
                extends JpaRepository<JobAttemptEntity, Long> {

        Page<JobAttemptEntity> findByJobId(
                        String jobId,
                        Pageable pageable);

        List<JobAttemptEntity> findByJobIdAndStepNameOrderByAttemptNumberAsc(
                        String jobId,
                        String stepName);

        Optional<JobAttemptEntity> findByJobIdAndStepNameAndAttemptNumber(
                        String jobId,
                        String stepName,
                        Integer attemptNumber);

        List<JobAttemptEntity> findByJobIdAndStatus(
                        String jobId,
                        JobAttemptStatus status);


        Page<JobAttemptEntity> findByJobIdAndStepName(
                        String jobId,
                        String stepName,
                        Pageable pageable);

        Page<JobAttemptEntity> findByJobIdAndStatus(
                        String jobId,
                        JobAttemptStatus status,
                        Pageable pageable);

        Page<JobAttemptEntity> findByJobIdAndStepNameAndStatus(
                        String jobId,
                        String stepName,
                        JobAttemptStatus status,
                        Pageable pageable);
}