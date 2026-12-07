package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleInstanceEntity;
import com.kamalkavin96.backend.oracle.repository.OracleInstanceRepository;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleInstancePersistenceService {

    private final OracleInstanceRepository instanceRepository;

    private final OracleTenancyRepository tenancyRepository;

    @Transactional
    public OracleInstanceEntity upsert(
            OracleInstanceEntity entity) {

        lockTenancy(entity.getTenancyId());

        prepareEntity(entity);

        return instanceRepository.save(entity);
    }

    @Transactional
    public List<OracleInstanceEntity> saveInstances(
            String tenancyId,
            List<OracleInstanceEntity> instances) {

        lockTenancy(tenancyId);

        Set<String> processed = new HashSet<>();

        for (OracleInstanceEntity entity : instances) {

            if (!tenancyId.equals(entity.getTenancyId())) {

                throw new IllegalArgumentException(
                        "Tenancy mismatch"
                );
            }

            if (!processed.add(entity.getInstanceId())) {

                throw new IllegalArgumentException(
                        "Duplicate instance ID"
                );
            }

            prepareEntity(entity);
        }

        return instanceRepository.saveAll(instances);
    }

    @Transactional
    public void markTerminating(
            String tenancyId,
            String instanceId) {

        lockTenancy(tenancyId);

        OracleInstanceEntity entity =
                instanceRepository
                        .findByTenancyIdAndInstanceId(
                                tenancyId,
                                instanceId
                        )
                        .orElseThrow();

        entity.setLifecycleState("TERMINATING");

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        instanceRepository.save(entity);
    }

    private void prepareEntity(
            OracleInstanceEntity entity) {

        instanceRepository
                .findByTenancyIdAndInstanceId(
                        entity.getTenancyId(),
                        entity.getInstanceId()
                )
                .ifPresent(existing -> {

                    entity.setId(existing.getId());

                    if (!Boolean.TRUE.equals(
                            entity.getNetworkDetailsAvailable())) {

                        entity.setPublicIp(existing.getPublicIp());
                        entity.setPrivateIp(existing.getPrivateIp());
                        entity.setSubnetId(existing.getSubnetId());
                        entity.setVnicId(existing.getVnicId());
                        entity.setVnics(existing.getVnics());
                    }
                });

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );
    }

    private void lockTenancy(String tenancyId) {

        tenancyRepository
                .findByTenancyIdForUpdate(tenancyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Oracle tenancy not found"
                        )
                );
    }
}