package com.kamalkavin96.backend.tailscale.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDnsEntity;

public interface TailscaleDnsRepository
        extends JpaRepository<TailscaleDnsEntity, Long> {

    Optional<TailscaleDnsEntity> findByAccountId(
        Long accountId
    );

    List<TailscaleDnsEntity> findAllByOrderByTailnetAsc();

    List<TailscaleDnsEntity>
        findByMagicDnsEnabledOrderByTailnetAsc(
            Boolean magicDnsEnabled
        );

    boolean existsByAccountId(Long accountId);

    long deleteByAccountId(Long accountId);
}