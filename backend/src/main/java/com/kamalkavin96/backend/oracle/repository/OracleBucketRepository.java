package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleBucketEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OracleBucketRepository
        extends JpaRepository<OracleBucketEntity, Long> {

    List<OracleBucketEntity>
    findAllByOrderByBucketNameAsc();

    List<OracleBucketEntity>
    findByTenancyIdOrderByBucketNameAsc(
            String tenancyId
    );

    List<OracleBucketEntity>
    findByTenancyIdAndRegionOrderByBucketNameAsc(
            String tenancyId,
            String region
    );

    List<OracleBucketEntity>
    findByTenancyIdAndCompartmentIdOrderByBucketNameAsc(
            String tenancyId,
            String compartmentId
    );

    Optional<OracleBucketEntity>
    findByTenancyIdAndRegionAndNamespaceNameAndBucketName(
            String tenancyId,
            String region,
            String namespaceName,
            String bucketName
    );

    long deleteByTenancyId(String tenancyId);
}