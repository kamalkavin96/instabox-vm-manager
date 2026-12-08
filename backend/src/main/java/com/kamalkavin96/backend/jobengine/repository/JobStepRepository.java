package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStepStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;


import java.util.Collection;
import java.util.List;
import java.util.Optional;


public interface JobStepRepository
        extends JpaRepository<JobStepEntity, Long> {

    List<JobStepEntity> findAllByJobIdOrderByStepOrderAsc(
            String jobId
    );

    Optional<JobStepEntity> findByJobIdAndStepName(
            String jobId,
            String stepName
    );

    Optional<JobStepEntity> findByJobIdAndStepOrder(
            String jobId,
            Integer stepOrder
    );

    Optional<JobStepEntity>
    findFirstByJobIdAndStatusNotInOrderByStepOrderAsc(
            String jobId,
            Collection<JobStepStatus> statuses
    );

    long countByJobId(String jobId);

    long countByJobIdAndStatusIn(
            String jobId,
            Collection<JobStepStatus> statuses
    );

    List<JobStepEntity> findByJobIdAndStatus(
            String jobId,
            JobStepStatus status
    );


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT s
            FROM JobStepEntity s
            WHERE s.jobId = :jobId
              AND s.stepName = :stepName
            """)
    Optional<JobStepEntity> findStepForUpdate(
            @Param("jobId") String jobId,
            @Param("stepName") String stepName
    );
    
}