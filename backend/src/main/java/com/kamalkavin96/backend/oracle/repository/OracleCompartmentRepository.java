package com.kamalkavin96.backend.oracle.repository;

import com.kamalkavin96.backend.oracle.entity.OracleCompartmentEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OracleCompartmentRepository
        extends JpaRepository<OracleCompartmentEntity, Long> {

    List<OracleCompartmentEntity>
        findAllByOrderByNameAsc();

    List<OracleCompartmentEntity>
        findByTenancyIdOrderByNameAsc(String tenancyId);

    Optional<OracleCompartmentEntity>
        findByTenancyIdAndCompartmentId(
            String tenancyId,
            String compartmentId
        );

    List<OracleCompartmentEntity>
        findByTenancyIdAndParentCompartmentIdOrderByNameAsc(
            String tenancyId,
            String parentCompartmentId
        );

    List<OracleCompartmentEntity>
        findByTenancyIdAndLifecycleStateOrderByNameAsc(
            String tenancyId,
            String lifecycleState
        );

    boolean existsByTenancyIdAndCompartmentId(
        String tenancyId,
        String compartmentId
    );

    long deleteByTenancyId(String tenancyId);

    long deleteByTenancyIdAndCompartmentId(
        String tenancyId,
        String compartmentId
    );
}