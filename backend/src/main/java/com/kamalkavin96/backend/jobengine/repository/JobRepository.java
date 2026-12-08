package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JobRepository
    extends JpaRepository<JobEntity, Long>,
    JpaSpecificationExecutor<JobEntity> {

  Optional<JobEntity> findByJobId(String jobId);

  boolean existsByJobId(String jobId);

  long countByStatus(JobStatus status);

  long countByProviderAndStatus(
      String provider,
      JobStatus status);

  Page<JobEntity> findByStatus(
      JobStatus status,
      Pageable pageable);

  Page<JobEntity> findByProvider(
      String provider,
      Pageable pageable);

  Page<JobEntity> findByJobType(
      String jobType,
      Pageable pageable);

  Page<JobEntity> findByAccountId(
      String accountId,
      Pageable pageable);

  List<JobEntity> findByParentJobId(String parentJobId);

  List<JobEntity> findByProcessorIdAndStatusIn(
      String processorId,
      Collection<JobStatus> statuses);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("""
      SELECT j
      FROM JobEntity j
      WHERE j.jobId = :jobId
      """)
  Optional<JobEntity> findByJobIdForUpdate(
      @Param("jobId") String jobId);

  @Query("""
      SELECT j.jobId
      FROM JobEntity j
      WHERE j.status IN :statuses
        AND (
            j.nextExecutionAt IS NULL
            OR j.nextExecutionAt <= :now
        )
      ORDER BY
          j.priorityWeight DESC,
          j.createdAt ASC,
          j.id ASC
      """)
  List<String> findExecutableJobIds(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now,
      Pageable pageable);

  @Query("""
      SELECT j.jobId
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND (
          j.leaseUntil IS NULL
          OR j.leaseUntil <= :now
      )
      ORDER BY j.leaseUntil ASC, j.id ASC
      """)
  List<String> findExpiredJobIds(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now,
      Pageable pageable);

  @Query("""
      SELECT j.status, COUNT(j)
      FROM JobEntity j
      GROUP BY j.status
      """)
  List<Object[]> countJobsGroupedByStatus();

  @Query("""
      SELECT j.provider, j.status, COUNT(j)
      FROM JobEntity j
      GROUP BY j.provider, j.status
      """)
  List<Object[]> countJobsGroupedByProviderAndStatus();

  Optional<JobEntity> findBySubmissionScopeAndSubmissionKey(
      String submissionScope,
      String submissionKey);

  @Query("""
      SELECT j.jobId
      FROM JobEntity j
      WHERE j.status IN :statuses
        AND j.provider = :provider
        AND (
              j.nextExecutionAt IS NULL
              OR j.nextExecutionAt <= :now
        )
      ORDER BY
          j.priorityWeight DESC,
          j.createdAt ASC,
          j.id ASC
      """)
  List<String> findExecutableJobIdsByProvider(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("provider") String provider,
      @Param("now") Instant now,
      Pageable pageable);

  @Query("""
      SELECT j.jobId
      FROM JobEntity j
      WHERE j.status = :status
        AND (
              j.leaseUntil IS NULL
              OR j.leaseUntil <= :now
        )
      ORDER BY j.leaseUntil ASC, j.id ASC
      """)
  List<String> findRecoverableJobIds(
      @Param("status") JobStatus status,
      @Param("now") Instant now,
      Pageable pageable);

  @Query("""
      SELECT j
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND (:provider IS NULL OR j.provider = :provider)
      AND (
          :dueOnly = false
          OR (
              j.nextExecutionAt IS NOT NULL
              AND j.nextExecutionAt <= :now
          )
      )
      ORDER BY
          j.priorityWeight DESC,
          j.createdAt ASC,
          j.id ASC
      """)
  Page<JobEntity> findQueueJobs(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("provider") String provider,
      @Param("dueOnly") boolean dueOnly,
      @Param("now") Instant now,
      Pageable pageable);

  @Query("""
      SELECT COUNT(j)
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND j.nextExecutionAt IS NOT NULL
      AND j.nextExecutionAt <= :now
      """)
  long countDueQueueJobs(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now);

  @Query("""
      SELECT COUNT(j)
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND j.nextExecutionAt > :now
      """)
  long countScheduledQueueJobs(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now);

  @Query("""
      SELECT COUNT(j)
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND j.nextExecutionAt IS NULL
      """)
  long countUnscheduledQueueJobs(
      @Param("statuses") Collection<JobStatus> statuses);

  @Query("""
      SELECT MIN(j.nextExecutionAt)
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND j.nextExecutionAt IS NOT NULL
      AND j.nextExecutionAt <= :now
      """)
  Instant findOldestDueExecutionAt(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now);

  @Query("""
      SELECT MIN(j.nextExecutionAt)
      FROM JobEntity j
      WHERE j.status IN :statuses
      AND j.nextExecutionAt > :now
      """)
  Instant findNextScheduledExecutionAt(
      @Param("statuses") Collection<JobStatus> statuses,
      @Param("now") Instant now);

}