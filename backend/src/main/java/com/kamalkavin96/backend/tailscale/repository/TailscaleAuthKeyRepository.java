package com.kamalkavin96.backend.tailscale.repository;

import com.kamalkavin96.backend.tailscale.entity.TailscaleAuthKeyEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TailscaleAuthKeyRepository extends JpaRepository<TailscaleAuthKeyEntity, Long> {
    List<TailscaleAuthKeyEntity> findAllByOrderByKeyCreatedAtDesc();

    List<TailscaleAuthKeyEntity> findByAccountIdOrderByKeyCreatedAtDesc(Long accountId);

    Optional<TailscaleAuthKeyEntity> findByAccountIdAndKeyId(Long accountId, String keyId);

    List<TailscaleAuthKeyEntity> findByAccountIdAndStatus(Long accountId, String status);

    long countByAccountId(Long accountId);

    long deleteByAccountId(Long accountId);
}
