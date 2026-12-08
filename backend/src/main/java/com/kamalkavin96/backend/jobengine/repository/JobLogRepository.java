package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobLogEntity;
import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.stereotype.Repository;

@Repository
public interface JobLogRepository
                extends JpaRepository<JobLogEntity, Long> {

        Page<JobLogEntity> findByJobIdOrderByIdAsc(
                        String jobId,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndStepNameOrderByIdAsc(
                        String jobId,
                        String stepName,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndLogLevelOrderByIdAsc(
                        String jobId,
                        JobLogLevel logLevel,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndIdGreaterThanOrderByIdAsc(
                        String jobId,
                        Long lastLogId,
                        Pageable pageable);

        long countByJobId(String jobId);

        Page<JobLogEntity> findByJobIdAndStepNameAndLogLevelOrderByIdAsc(
                        String jobId,
                        String stepName,
                        JobLogLevel logLevel,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndIdGreaterThanAndStepNameOrderByIdAsc(
                        String jobId,
                        Long afterId,
                        String stepName,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndIdGreaterThanAndLogLevelOrderByIdAsc(
                        String jobId,
                        Long afterId,
                        JobLogLevel logLevel,
                        Pageable pageable);

        Page<JobLogEntity> findByJobIdAndIdGreaterThanAndStepNameAndLogLevelOrderByIdAsc(
                        String jobId,
                        Long afterId,
                        String stepName,
                        JobLogLevel logLevel,
                        Pageable pageable);
}