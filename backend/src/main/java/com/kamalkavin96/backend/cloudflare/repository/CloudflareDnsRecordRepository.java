package com.kamalkavin96.backend.cloudflare.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareDnsRecordEntity;

@Repository
public interface CloudflareDnsRecordRepository
        extends JpaRepository<CloudflareDnsRecordEntity, Long> {

    List<CloudflareDnsRecordEntity>
            findAllByOrderByNameAsc();

    List<CloudflareDnsRecordEntity>
            findByAccountIdOrderByNameAsc(
                    String accountId
            );

    List<CloudflareDnsRecordEntity>
            findByAccountIdAndZoneIdOrderByNameAsc(
                    String accountId,
                    String zoneId
            );

    List<CloudflareDnsRecordEntity>
            findByAccountIdAndZoneIdAndType(
                    String accountId,
                    String zoneId,
                    String type
            );

    Optional<CloudflareDnsRecordEntity>
            findByAccountIdAndZoneIdAndRecordId(
                    String accountId,
                    String zoneId,
                    String recordId
            );

    boolean existsByAccountIdAndZoneIdAndRecordId(
            String accountId,
            String zoneId,
            String recordId
    );

    long countByAccountId(String accountId);

    long countByAccountIdAndZoneId(
            String accountId,
            String zoneId
    );

    long deleteByAccountId(
            String accountId
    );

    long deleteByAccountIdAndZoneId(
            String accountId,
            String zoneId
    );

    long deleteByAccountIdAndZoneIdAndRecordId(
            String accountId,
            String zoneId,
            String recordId
    );
}