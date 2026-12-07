package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OracleTenancyRepository
        extends JpaRepository<OracleTenancyEntity, Long> {

    Optional<OracleTenancyEntity> findByTenancyId(
            String tenancyId
    );

    Optional<OracleTenancyEntity> findByAccountName(
            String accountName
    );

    boolean existsByTenancyId(
            String tenancyId
    );

    List<OracleTenancyEntity>
    findAllByOrderByAccountNameAsc();

    List<OracleTenancyEntity>
    findByRegionOrderByAccountNameAsc(
            String region
    );

    List<OracleTenancyEntity>
    findByCredentialsVerifiedOrderByAccountNameAsc(
            Boolean credentialsVerified
    );

    long deleteByTenancyId(
            String tenancyId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT tenancy
            FROM OracleTenancyEntity tenancy
            WHERE tenancy.tenancyId = :tenancyId
            """)
    Optional<OracleTenancyEntity> findByTenancyIdForUpdate(
            @Param("tenancyId") String tenancyId
    );
}