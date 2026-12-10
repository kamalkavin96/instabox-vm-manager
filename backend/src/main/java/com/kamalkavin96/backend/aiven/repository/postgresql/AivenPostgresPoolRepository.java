package com.kamalkavin96.backend.aiven.repository.postgresql;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresPoolEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenPostgresPoolRepository
        extends JpaRepository<AivenPostgresPoolEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresPoolEntity> findByService_IdOrderByPoolNameAsc(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresPoolEntity> findByService_IdAndPresentTrueOrderByPoolNameAsc(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenPostgresPoolEntity> findByService_IdAndPoolName(

            Long serviceId,

            String poolName);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresPoolEntity> findByService_IdAndDatabaseNameAndPresentTrue(

            Long serviceId,

            String databaseName);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresPoolEntity> findByService_IdAndUsernameAndPresentTrue(

            Long serviceId,

            String username);

    boolean existsByService_IdAndPoolNameAndPresentTrue(

            Long serviceId,

            String poolName);

    long countByService_IdAndPresentTrue(
            Long serviceId);
}