package com.kamalkavin96.backend.aiven.repository.kafka;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaAclEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenKafkaAclRepository
        extends JpaRepository<AivenKafkaAclEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaAclEntity>
    findByService_IdOrderByUsernameAscTopicAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaAclEntity>
    findByService_IdAndPresentTrueOrderByUsernameAscTopicAsc(
            Long serviceId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    Optional<AivenKafkaAclEntity>
    findByService_IdAndAclId(
            Long serviceId,
            String aclId
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaAclEntity>
    findByService_IdAndUsernameAndPresentTrue(
            Long serviceId,
            String username
    );

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaAclEntity>
    findByService_IdAndTopicAndPresentTrue(
            Long serviceId,
            String topic
    );

    boolean existsByService_IdAndAclIdAndPresentTrue(
            Long serviceId,
            String aclId
    );

    long countByService_IdAndPresentTrue(
            Long serviceId
    );
}