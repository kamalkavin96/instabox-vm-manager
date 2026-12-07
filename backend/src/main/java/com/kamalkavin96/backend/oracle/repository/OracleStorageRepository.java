package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleStorageEntity;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OracleStorageRepository
        extends JpaRepository<OracleStorageEntity, Long> {

    List<OracleStorageEntity>
    findAllByOrderByDisplayNameAsc();

    List<OracleStorageEntity>
    findByResourceTypeOrderByDisplayNameAsc(
            OracleStorageType resourceType
    );

    List<OracleStorageEntity>
    findByTenancyIdOrderByDisplayNameAsc(
            String tenancyId
    );

    List<OracleStorageEntity>
    findByTenancyIdAndResourceTypeOrderByDisplayNameAsc(
            String tenancyId,
            OracleStorageType resourceType
    );

    List<OracleStorageEntity>
    findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(
            String tenancyId,
            String compartmentId
    );

    Optional<OracleStorageEntity>
    findByTenancyIdAndResourceId(
            String tenancyId,
            String resourceId
    );

    List<OracleStorageEntity>
    findByTenancyIdAndSourceResourceId(
            String tenancyId,
            String sourceResourceId
    );

    long deleteByTenancyId(String tenancyId);

    long deleteByTenancyIdAndResourceId(
            String tenancyId,
            String resourceId
    );
}