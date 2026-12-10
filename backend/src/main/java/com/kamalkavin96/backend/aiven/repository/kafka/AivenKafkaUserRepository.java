package com.kamalkavin96.backend.aiven.repository.kafka;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaUserEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenKafkaUserRepository
        extends JpaRepository<AivenKafkaUserEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaUserEntity>
    findByService_IdOrderByUsernameAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaUserEntity>
    findByService_IdAndPresentTrueOrderByUsernameAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenKafkaUserEntity>
    findByService_IdAndUsername(
            Long serviceId,
            String username
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaUserEntity>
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