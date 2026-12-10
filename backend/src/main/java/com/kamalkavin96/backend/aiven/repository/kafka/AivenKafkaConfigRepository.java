package com.kamalkavin96.backend.aiven.repository.kafka;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConfigEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenKafkaConfigRepository
        extends JpaRepository<AivenKafkaConfigEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenKafkaConfigEntity> findByService_Id(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConfigEntity> findByServiceVersion(
            String serviceVersion
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConfigEntity> findByConfigSyncedAtIsNull();

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConfigEntity> findBySchemaSyncedAtIsNull();

    boolean existsByService_Id(
            Long serviceId
    );
}