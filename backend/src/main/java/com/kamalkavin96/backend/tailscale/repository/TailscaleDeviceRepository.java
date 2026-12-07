package com.kamalkavin96.backend.tailscale.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDeviceEntity;

public interface TailscaleDeviceRepository
        extends JpaRepository<TailscaleDeviceEntity, Long> {

    List<TailscaleDeviceEntity>
        findAllByOrderByHostnameAsc();

    List<TailscaleDeviceEntity>
        findByAccountIdOrderByHostnameAsc(Long accountId);

    Optional<TailscaleDeviceEntity>
        findByAccountIdAndDeviceId(
            Long accountId,
            String deviceId
        );

    List<TailscaleDeviceEntity>
        findByAccountIdAndAuthorizedOrderByHostnameAsc(
            Long accountId,
            Boolean authorized
        );

    long countByAccountId(Long accountId);

    long deleteByAccountId(Long accountId);

    long deleteByAccountIdAndDeviceId(
        Long accountId,
        String deviceId
    );
}