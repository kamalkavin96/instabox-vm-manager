package com.kamalkavin96.backend.aiven.repository.postgresql;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresDatabaseEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenPostgresDatabaseRepository
        extends JpaRepository<AivenPostgresDatabaseEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresDatabaseEntity> findByService_IdOrderByDatabaseNameAsc(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresDatabaseEntity> findByService_IdAndPresentTrueOrderByDatabaseNameAsc(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenPostgresDatabaseEntity> findByService_IdAndDatabaseName(

            Long serviceId,

            String databaseName);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresDatabaseEntity> findByDatabaseName(
            String databaseName);

    boolean existsByService_IdAndDatabaseNameAndPresentTrue(

            Long serviceId,

            String databaseName);

    long countByService_IdAndPresentTrue(
            Long serviceId);
}