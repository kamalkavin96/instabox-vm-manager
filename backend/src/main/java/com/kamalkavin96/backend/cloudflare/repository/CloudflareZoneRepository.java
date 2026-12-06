package com.kamalkavin96.backend.cloudflare.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareZoneEntity;

@Repository
public interface CloudflareZoneRepository
        extends JpaRepository<CloudflareZoneEntity, Long> {

    List<CloudflareZoneEntity> findAllByOrderByNameAsc();

    List<CloudflareZoneEntity> findByAccountId(
            String accountId
    );

    List<CloudflareZoneEntity> findByAccountIdOrderByNameAsc(
            String accountId
    );

    Optional<CloudflareZoneEntity> findByAccountIdAndZoneId(
            String accountId,
            String zoneId
    );

    Optional<CloudflareZoneEntity> findByAccountIdAndName(
            String accountId,
            String name
    );

    List<CloudflareZoneEntity> findByAccountIdAndStatus(
            String accountId,
            String status
    );

    boolean existsByAccountIdAndZoneId(
            String accountId,
            String zoneId
    );

    long countByAccountId(
            String accountId
    );

    long deleteByAccountId(
            String accountId
    );

    long deleteByAccountIdAndZoneId(
            String accountId,
            String zoneId
    );
}