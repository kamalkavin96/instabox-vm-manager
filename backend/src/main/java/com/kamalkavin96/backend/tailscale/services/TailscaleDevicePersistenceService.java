package com.kamalkavin96.backend.tailscale.services;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDeviceEntity;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleDeviceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TailscaleDevicePersistenceService {

    private final TailscaleDeviceRepository repository;

    private final TailscaleAccountRepository accountRepository;

    @Transactional
    public TailscaleDeviceEntity upsert(
            TailscaleDeviceEntity entity) {

        lockAccount(entity.getAccountId());

        return saveDevice(entity);
    }

    @Transactional
    public int saveAll(
            Long accountId,
            List<TailscaleDeviceEntity> devices,
            boolean removeMissing) {

        lockAccount(accountId);

        for (TailscaleDeviceEntity device : devices) {

            if (!accountId.equals(device.getAccountId())) {

                throw new IllegalArgumentException(
                    "Device account mismatch"
                );
            }

            saveDevice(device);
        }

        if (removeMissing) {

            Set<String> remoteIds = devices.stream()

                .map(TailscaleDeviceEntity::getDeviceId)

                .collect(Collectors.toSet());

            List<TailscaleDeviceEntity> missing =
                repository
                    .findByAccountIdOrderByHostnameAsc(accountId)
                    .stream()
                    .filter(device ->
                        !remoteIds.contains(device.getDeviceId())
                    )
                    .toList();

            repository.deleteAll(missing);
        }

        return devices.size();
    }

    @Transactional
    public void updateRoutes(
            Long accountId,
            String deviceId,
            List<String> advertisedRoutes,
            List<String> enabledRoutes) {

        lockAccount(accountId);

        TailscaleDeviceEntity entity = repository
            .findByAccountIdAndDeviceId(accountId, deviceId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Device not found"
                )
            );

        entity.setAdvertisedRoutes(advertisedRoutes);

        entity.setEnabledRoutes(enabledRoutes);

        repository.save(entity);
    }

    @Transactional
    public void deleteLocal(
            Long accountId,
            String deviceId) {

        lockAccount(accountId);

        repository.deleteByAccountIdAndDeviceId(
            accountId,
            deviceId
        );
    }

    private TailscaleDeviceEntity saveDevice(
            TailscaleDeviceEntity entity) {

        repository.findByAccountIdAndDeviceId(

            entity.getAccountId(),

            entity.getDeviceId()

        ).ifPresent(existing -> {

            entity.setId(existing.getId());

            if (entity.getAdvertisedRoutes() == null) {

                entity.setAdvertisedRoutes(
                    existing.getAdvertisedRoutes()
                );
            }

            if (entity.getEnabledRoutes() == null) {

                entity.setEnabledRoutes(
                    existing.getEnabledRoutes()
                );
            }
        });

        return repository.save(entity);
    }

    private void lockAccount(Long accountId) {

        accountRepository.findByIdForUpdate(accountId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Tailscale account not found"
                )
            );
    }
}