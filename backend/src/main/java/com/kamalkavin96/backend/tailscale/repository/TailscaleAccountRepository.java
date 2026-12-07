package com.kamalkavin96.backend.tailscale.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.kamalkavin96.backend.tailscale.entity.TailscaleAccountEntity;

import jakarta.persistence.LockModeType;

public interface TailscaleAccountRepository
                extends JpaRepository<TailscaleAccountEntity, Long> {

        Optional<TailscaleAccountEntity> findByTailnet(
                        String tailnet);

        boolean existsByTailnet(
                        String tailnet);

        List<TailscaleAccountEntity> findAllByOrderByAccountNameAsc();

        List<TailscaleAccountEntity> findByCredentialsVerifiedOrderByAccountNameAsc(
                        boolean credentialsVerified);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT account
                        FROM TailscaleAccountEntity account
                        WHERE account.id = :accountId
                        """)
        Optional<TailscaleAccountEntity> findByIdForUpdate(
                        @Param("accountId") Long accountId);
}