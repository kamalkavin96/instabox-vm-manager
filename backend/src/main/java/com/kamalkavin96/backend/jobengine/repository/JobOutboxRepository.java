package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobOutboxEntity;
import com.kamalkavin96.backend.jobengine.enums.JobOutboxStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface JobOutboxRepository
        extends JpaRepository<JobOutboxEntity, Long> {

    Optional<JobOutboxEntity> findByEventId(String eventId);

    List<JobOutboxEntity> findByJobId(String jobId);

    long countByStatus(JobOutboxStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT e
            FROM JobOutboxEntity e
            WHERE e.eventId = :eventId
            """)
    Optional<JobOutboxEntity> findByEventIdForUpdate(
            @Param("eventId") String eventId);

    @Query("""
            SELECT e.eventId
            FROM JobOutboxEntity e
            WHERE e.status IN :statuses
              AND (
                  e.nextAttemptAt IS NULL
                  OR e.nextAttemptAt <= :now
              )
            ORDER BY e.createdAt ASC, e.id ASC
            """)
    List<String> findPublishableEventIds(
            @Param("statuses") Collection<JobOutboxStatus> statuses,

            @Param("now") Instant now,

            Pageable pageable);

    @Query("""
            SELECT e.eventId
            FROM JobOutboxEntity e
            WHERE e.status = :status
              AND e.leaseUntil <= :now
            """)
    List<String> findExpiredPublishingEventIds(
            @Param("status") JobOutboxStatus status,
            @Param("now") Instant now,
            Pageable pageable);


}