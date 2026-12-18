package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleHeatWaveEntity;
import com.kamalkavin96.backend.oracle.repository
        .OracleHeatWaveRepository;
import com.kamalkavin96.backend.oracle.repository
        .OracleTenancyRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OracleHeatWavePersistenceService {

    private final OracleHeatWaveRepository repository;
    private final OracleTenancyRepository tenancyRepository;

    @Transactional
    public OracleHeatWaveEntity upsert(
            OracleHeatWaveEntity entity
    ) {

        lockTenancy(entity.getTenancyId());

        return saveEntity(entity);
    }

    @Transactional
    public List<OracleHeatWaveEntity> saveAll(
            String tenancyId,
            List<OracleHeatWaveEntity> entities
    ) {

        lockTenancy(tenancyId);

        List<OracleHeatWaveEntity> saved =
                new ArrayList<>();

        for (OracleHeatWaveEntity entity : entities) {

            if (!tenancyId.equals(entity.getTenancyId())) {

                throw new IllegalArgumentException(
                        "Tenancy mismatch"
                );
            }

            saved.add(saveEntity(entity));
        }

        return saved;
    }

    @Transactional
    public void deleteLocal(
            String tenancyId,
            String dbSystemId
    ) {

        lockTenancy(tenancyId);

        repository.deleteByTenancyIdAndDbSystemId(
                tenancyId,
                dbSystemId
        );
    }

    private OracleHeatWaveEntity saveEntity(
            OracleHeatWaveEntity entity
    ) {

        repository.findByTenancyIdAndDbSystemId(

                entity.getTenancyId(),

                entity.getDbSystemId()

        ).ifPresent(existing ->
                entity.setId(existing.getId())
        );

        return repository.save(entity);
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