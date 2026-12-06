package com.kamalkavin96.backend.cloudflare.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;

import jakarta.persistence.LockModeType;

@Repository
public interface CloudflareAccountRepository
        extends JpaRepository<CloudflareAccountEntity, Long> {

    Optional<CloudflareAccountEntity> findByAccountId(
            String accountId
    );

    Optional<CloudflareAccountEntity> findByName(
            String name
    );

    boolean existsByAccountId(
            String accountId
    );

    long deleteByAccountId(
            String accountId
    );

    List<CloudflareAccountEntity> findAllByOrderByNameAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT account
            FROM CloudflareAccountEntity account
            WHERE account.accountId = :accountId
            """)
    Optional<CloudflareAccountEntity> findByAccountIdForUpdate(

            @Param("accountId")
            String accountId
    );
}