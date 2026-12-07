package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleCompartmentEntity;
import com.kamalkavin96.backend.oracle.repository.OracleCompartmentRepository;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class OracleCompartmentPersistenceService {

    private final OracleCompartmentRepository compartmentRepository;

    private final OracleTenancyRepository tenancyRepository;

    @Transactional
    public OracleCompartmentEntity upsertCompartment(
            OracleCompartmentEntity entity) {

        lockTenancy(entity.getTenancyId());

        compartmentRepository
                .findByTenancyIdAndCompartmentId(
                        entity.getTenancyId(),
                        entity.getCompartmentId()
                )
                .ifPresent(existing ->
                        entity.setId(existing.getId())
                );

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return compartmentRepository.save(entity);
    }

    @Transactional
    public List<OracleCompartmentEntity> reconcileCompartments(
            String tenancyId,
            List<OracleCompartmentEntity> sourceCompartments) {

        lockTenancy(tenancyId);

        Objects.requireNonNull(
                sourceCompartments,
                "Source compartments cannot be null"
        );

        Map<String, OracleCompartmentEntity> existingMap =
                new HashMap<>();

        compartmentRepository
                .findByTenancyIdOrderByNameAsc(tenancyId)
                .forEach(entity ->
                        existingMap.put(
                                entity.getCompartmentId(),
                                entity
                        )
                );

        Set<String> processedIds = new HashSet<>();

        for (OracleCompartmentEntity entity : sourceCompartments) {

            if (!tenancyId.equals(entity.getTenancyId())) {

                throw new IllegalArgumentException(
                        "Compartment tenancy mismatch"
                );
            }

            if (!processedIds.add(entity.getCompartmentId())) {

                throw new IllegalArgumentException(
                        "Duplicate compartment ID"
                );
            }

            OracleCompartmentEntity existing =
                    existingMap.get(entity.getCompartmentId());

            if (existing != null) {

                entity.setId(existing.getId());
            }

            entity.setSyncedAt(
                    OffsetDateTime.now(ZoneOffset.UTC)
            );
        }

        List<OracleCompartmentEntity> saved =
                compartmentRepository.saveAll(sourceCompartments);

        log.info(
                "Synchronized {} compartments for tenancy {}",
                saved.size(),
                tenancyId
        );

        return saved;
    }

    @Transactional
    public void markDeleting(
            String tenancyId,
            String compartmentId) {

        lockTenancy(tenancyId);

        OracleCompartmentEntity entity =
                compartmentRepository
                        .findByTenancyIdAndCompartmentId(
                                tenancyId,
                                compartmentId
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Compartment not found"
                                )
                        );

        entity.setLifecycleState("DELETING");

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        compartmentRepository.save(entity);
    }

    @Transactional
    public void deleteLocalCompartment(
            String tenancyId,
            String compartmentId) {

        lockTenancy(tenancyId);

        compartmentRepository
                .deleteByTenancyIdAndCompartmentId(
                        tenancyId,
                        compartmentId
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