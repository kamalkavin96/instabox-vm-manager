package com.kamalkavin96.backend.aiven.repository.postgresql;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresConfigEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenPostgresConfigRepository
        extends JpaRepository<AivenPostgresConfigEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenPostgresConfigEntity> findByService_Id(
            Long serviceId);

    boolean existsByService_Id(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresConfigEntity> findByServiceVersion(
            String serviceVersion);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresConfigEntity> findByConfigSyncedAtIsNull();

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresConfigEntity> findBySchemaSyncedAtIsNull();
}