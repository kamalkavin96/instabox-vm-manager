package com.kamalkavin96.backend.cloudflare.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareTunnelEntity;

@Repository
public interface CloudflareTunnelRepository
        extends JpaRepository<CloudflareTunnelEntity, Long> {

    List<CloudflareTunnelEntity> findByAccountId(
            String accountId
    );

    List<CloudflareTunnelEntity> findAllByOrderByNameAsc();

    List<CloudflareTunnelEntity> findByAccountIdOrderByNameAsc(
            String accountId
    );

    Optional<CloudflareTunnelEntity> findByAccountIdAndTunnelId(
            String accountId,
            String tunnelId
    );

    List<CloudflareTunnelEntity> findByAccountIdAndStatus(
            String accountId,
            String status
    );

    boolean existsByAccountIdAndTunnelId(
            String accountId,
            String tunnelId
    );

    long countByAccountId(
            String accountId
    );

    long deleteByAccountId(
            String accountId
    );

    long deleteByAccountIdAndTunnelId(
            String accountId,
            String tunnelId
    );
}