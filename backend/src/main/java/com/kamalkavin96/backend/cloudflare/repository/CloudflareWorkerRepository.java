package com.kamalkavin96.backend.cloudflare.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareWorkerEntity;

@Repository
public interface CloudflareWorkerRepository
        extends JpaRepository<CloudflareWorkerEntity, Long> {

    List<CloudflareWorkerEntity> findByAccountId(
            String accountId
    );

    List<CloudflareWorkerEntity> findAllByOrderByNameAsc();

    List<CloudflareWorkerEntity> findByAccountIdOrderByNameAsc(
            String accountId
    );

    Optional<CloudflareWorkerEntity> findByAccountIdAndWorkerId(
            String accountId,
            String workerId
    );

    Optional<CloudflareWorkerEntity> findByAccountIdAndName(
            String accountId,
            String name
    );

    boolean existsByAccountIdAndWorkerId(
            String accountId,
            String workerId
    );

    long countByAccountId(
            String accountId
    );

    long deleteByAccountId(
            String accountId
    );

    long deleteByAccountIdAndWorkerId(
            String accountId,
            String workerId
    );
}