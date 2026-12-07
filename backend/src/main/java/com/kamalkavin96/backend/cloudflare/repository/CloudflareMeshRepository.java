package com.kamalkavin96.backend.cloudflare.repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareMeshEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CloudflareMeshRepository
        extends JpaRepository<CloudflareMeshEntity, Long> {

    Optional<CloudflareMeshEntity>
    findByAccountIdAndNodeId(
            String accountId,
            String nodeId
    );

    List<CloudflareMeshEntity>
    findAllByOrderByNameAsc();

    List<CloudflareMeshEntity>
    findByAccountIdOrderByNameAsc(
            String accountId
    );

    List<CloudflareMeshEntity>
    findByAccountIdAndStatusOrderByNameAsc(
            String accountId,
            String status
    );

    boolean existsByAccountIdAndNodeId(
            String accountId,
            String nodeId
    );

    long deleteByAccountIdAndNodeId(
            String accountId,
            String nodeId
    );

    long deleteByAccountId(
            String accountId
    );
}