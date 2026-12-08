package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.entity.JobResourceLockEntity;
import com.kamalkavin96.backend.jobengine.exception.JobConflictException;
import com.kamalkavin96.backend.jobengine.repository.JobResourceLockRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class JobResourceLockService {

    private final JobResourceLockRepository repository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void acquire(
            String lockKey,
            String jobId,
            String provider,
            String resourceId) {

        if (lockKey == null || lockKey.isBlank()) {
            return;
        }

        Optional<JobResourceLockEntity> existingLock = repository.findByLockKeyForUpdate(lockKey);

        if (existingLock.isPresent()) {

            JobResourceLockEntity lock = existingLock.get();

            if (jobId.equals(lock.getOwnerJobId())) {
                return;
            }

            throw new JobConflictException(
                    "Resource is already locked by job: "
                            + lock.getOwnerJobId());
        }

        JobResourceLockEntity lock = JobResourceLockEntity.builder()
                .lockKey(lockKey)
                .ownerJobId(jobId)
                .provider(provider)
                .resourceId(resourceId)
                .acquiredAt(Instant.now())
                .fencingToken(0L)
                .build();

        repository.saveAndFlush(lock);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void releaseByJobId(String jobId) {

        repository.deleteByOwnerJobId(jobId);
    }

    @Transactional(readOnly = true)
    public boolean isLocked(String lockKey) {

        return repository.existsByLockKey(lockKey);
    }

    @Transactional(readOnly = true)
    public Optional<JobResourceLockEntity> findLock(
            String lockKey) {

        return repository.findByLockKey(lockKey);
    }

    @Transactional(readOnly = true)
    public Optional<String> findOwner(String lockKey) {

        return repository.findByLockKey(lockKey)
                .map(JobResourceLockEntity::getOwnerJobId);
    }
}