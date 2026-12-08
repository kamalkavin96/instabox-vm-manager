package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobProcessorEntity;
import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;


import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JobProcessorRepository
        extends JpaRepository<JobProcessorEntity, Long> {

    Optional<JobProcessorEntity> findByProcessorId(
            String processorId);

    List<JobProcessorEntity> findByStatus(
            JobProcessorStatus status);

    List<JobProcessorEntity> findByStatusIn(
            Collection<JobProcessorStatus> statuses);

    long countByStatus(JobProcessorStatus status);

    List<JobProcessorEntity> findByStatusInAndLastHeartbeatAtBefore(
            Collection<JobProcessorStatus> statuses,
            Instant heartbeatThreshold);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM JobProcessorEntity p
            WHERE p.processorId = :processorId
            """)
    Optional<JobProcessorEntity> findByProcessorIdForUpdate(
            @Param("processorId") String processorId);
}