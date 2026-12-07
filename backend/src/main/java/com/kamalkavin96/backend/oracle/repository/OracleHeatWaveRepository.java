package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleHeatWaveEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OracleHeatWaveRepository
        extends JpaRepository<OracleHeatWaveEntity, Long> {

    List<OracleHeatWaveEntity>
    findAllByOrderByDisplayNameAsc();

    List<OracleHeatWaveEntity>
    findByTenancyIdOrderByDisplayNameAsc(
            String tenancyId
    );

    List<OracleHeatWaveEntity>
    findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(
            String tenancyId,
            String compartmentId
    );

    List<OracleHeatWaveEntity>
    findByTenancyIdAndRegionOrderByDisplayNameAsc(
            String tenancyId,
            String region
    );

    List<OracleHeatWaveEntity>
    findByTenancyIdAndCompartmentIdAndRegionOrderByDisplayNameAsc(
            String tenancyId,
            String compartmentId,
            String region
    );

    Optional<OracleHeatWaveEntity>
    findByTenancyIdAndDbSystemId(
            String tenancyId,
            String dbSystemId
    );

    boolean existsByTenancyIdAndDbSystemId(
            String tenancyId,
            String dbSystemId
    );

    long deleteByTenancyId(
            String tenancyId
    );

    long deleteByTenancyIdAndDbSystemId(
            String tenancyId,
            String dbSystemId
    );
}