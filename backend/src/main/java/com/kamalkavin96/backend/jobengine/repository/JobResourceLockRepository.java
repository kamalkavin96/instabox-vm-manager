package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobResourceLockEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface JobResourceLockRepository
        extends JpaRepository<JobResourceLockEntity, Long> {

    Optional<JobResourceLockEntity> findByLockKey(
            String lockKey);

    boolean existsByLockKey(String lockKey);

    List<JobResourceLockEntity> findByOwnerJobId(
            String ownerJobId);

    long deleteByOwnerJobId(String ownerJobId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT r
            FROM JobResourceLockEntity r
            WHERE r.lockKey = :lockKey
            """)
    Optional<JobResourceLockEntity> findByLockKeyForUpdate(
            @Param("lockKey") String lockKey);
}