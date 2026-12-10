package com.kamalkavin96.backend.aiven.repository.postgresql;

import com.kamalkavin96.backend.aiven.entity.postgresql.AivenPostgresUserEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenPostgresUserRepository
        extends JpaRepository<AivenPostgresUserEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresUserEntity>
    findByService_IdOrderByUsernameAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresUserEntity>
    findByService_IdAndPresentTrueOrderByUsernameAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenPostgresUserEntity>
    findByService_IdAndUsername(

            Long serviceId,

            String username
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenPostgresUserEntity>
    findByUsername(
            String username
    );

    boolean existsByService_IdAndUsernameAndPresentTrue(

            Long serviceId,

            String username
    );

    long countByService_IdAndPresentTrue(
            Long serviceId
    );
}