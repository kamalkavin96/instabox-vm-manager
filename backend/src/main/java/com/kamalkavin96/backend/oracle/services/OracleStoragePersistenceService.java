package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleStorageEntity;
import com.kamalkavin96.backend.oracle.repository.OracleStorageRepository;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OracleStoragePersistenceService {

    private final OracleStorageRepository repository;

    private final OracleTenancyRepository tenancyRepository;


    @Transactional
    public OracleStorageEntity upsert(
            OracleStorageEntity entity) {

        lockTenancy(entity.getTenancyId());

        return save(entity);
    }


    @Transactional
    public int saveAll(

            String tenancyId,

            List<OracleStorageEntity> resources) {

        lockTenancy(tenancyId);

        for (OracleStorageEntity resource : resources) {

            if (!tenancyId.equals(resource.getTenancyId())) {

                throw new IllegalArgumentException(
                        "Tenancy mismatch"
                );
            }

            save(resource);
        }

        return resources.size();
    }


    @Transactional
    public void markDeleting(
            String tenancyId,
            String resourceId) {

        lockTenancy(tenancyId);

        repository.findByTenancyIdAndResourceId(
                tenancyId,
                resourceId
        ).ifPresent(entity -> {

            entity.setLifecycleState("TERMINATING");

            repository.save(entity);
        });
    }


    private OracleStorageEntity save(
            OracleStorageEntity entity) {

        repository.findByTenancyIdAndResourceId(

                entity.getTenancyId(),

                entity.getResourceId()

        ).ifPresent(existing ->
                entity.setId(existing.getId())
        );

        return repository.save(entity);
    }


    private void lockTenancy(String tenancyId) {

        tenancyRepository.findByTenancyIdForUpdate(
                tenancyId
        ).orElseThrow(() ->

                new ResponseStatusException(

                        HttpStatus.NOT_FOUND,

                        "Oracle tenancy not found"
                )
        );
    }
}