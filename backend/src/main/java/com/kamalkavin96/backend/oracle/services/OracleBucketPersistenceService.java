package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleBucketEntity;
import com.kamalkavin96.backend.oracle.repository.*;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OracleBucketPersistenceService {

    private final OracleBucketRepository repository;

    private final OracleTenancyRepository tenancyRepository;


    @Transactional
    public OracleBucketEntity upsert(
            OracleBucketEntity bucket) {

        lockTenancy(bucket.getTenancyId());

        return save(bucket);
    }


    @Transactional
    public int saveAll(

            String tenancyId,

            List<OracleBucketEntity> buckets) {

        lockTenancy(tenancyId);

        for (OracleBucketEntity bucket : buckets) {

            if (!tenancyId.equals(bucket.getTenancyId())) {

                throw new IllegalArgumentException(
                        "Tenancy mismatch"
                );
            }

            save(bucket);
        }

        return buckets.size();
    }


    @Transactional
    public void deleteLocal(
            String tenancyId,
            Long id) {

        lockTenancy(tenancyId);

        repository.findById(id)

                .filter(bucket ->
                        tenancyId.equals(bucket.getTenancyId())
                )

                .ifPresent(repository::delete);
    }


    private OracleBucketEntity save(
            OracleBucketEntity bucket) {

        repository
                .findByTenancyIdAndRegionAndNamespaceNameAndBucketName(

                        bucket.getTenancyId(),

                        bucket.getRegion(),

                        bucket.getNamespaceName(),

                        bucket.getBucketName()
                )

                .ifPresent(existing ->
                        bucket.setId(existing.getId())
                );

        return repository.save(bucket);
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