package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleInstanceEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OracleInstanceRepository
        extends JpaRepository<OracleInstanceEntity, Long> {

    List<OracleInstanceEntity>
        findAllByOrderByDisplayNameAsc();

    List<OracleInstanceEntity>
        findByTenancyIdOrderByDisplayNameAsc(
                String tenancyId
        );

    List<OracleInstanceEntity>
        findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(
                String tenancyId,
                String compartmentId
        );

    List<OracleInstanceEntity>
        findByTenancyIdAndRegionOrderByDisplayNameAsc(
                String tenancyId,
                String region
        );

    List<OracleInstanceEntity>
        findByTenancyIdAndCompartmentIdAndRegionOrderByDisplayNameAsc(
                String tenancyId,
                String compartmentId,
                String region
        );

    Optional<OracleInstanceEntity>
        findByTenancyIdAndInstanceId(
                String tenancyId,
                String instanceId
        );

    long deleteByTenancyId(String tenancyId);

    long deleteByTenancyIdAndCompartmentId(
            String tenancyId,
            String compartmentId
    );

    long deleteByTenancyIdAndInstanceId(
            String tenancyId,
            String instanceId
    );
}