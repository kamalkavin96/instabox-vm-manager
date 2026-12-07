package com.kamalkavin96.backend.cloudflare.repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareDomainEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface CloudflareDomainRepository
        extends JpaRepository<CloudflareDomainEntity, Long> {

    List<CloudflareDomainEntity>
    findAllByOrderByDomainNameAsc();

    List<CloudflareDomainEntity>
    findByAccountIdOrderByDomainNameAsc(
            String accountId
    );

    Optional<CloudflareDomainEntity>
    findByAccountIdAndDomainName(
            String accountId,
            String domainName
    );

    List<CloudflareDomainEntity>
    findByAccountIdAndStatusOrderByDomainNameAsc(
            String accountId,
            String status
    );

    List<CloudflareDomainEntity>
    findByAccountIdAndDomainExpiresAtBetweenOrderByDomainExpiresAtAsc(
            String accountId,
            OffsetDateTime from,
            OffsetDateTime to
    );

    boolean existsByAccountIdAndDomainName(
            String accountId,
            String domainName
    );

    long deleteByAccountIdAndDomainName(
            String accountId,
            String domainName
    );

    long deleteByAccountId(
            String accountId
    );
}