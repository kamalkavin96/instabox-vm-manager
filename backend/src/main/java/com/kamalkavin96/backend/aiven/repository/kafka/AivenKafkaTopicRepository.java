package com.kamalkavin96.backend.aiven.repository.kafka;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaTopicEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AivenKafkaTopicRepository
        extends JpaRepository<AivenKafkaTopicEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaTopicEntity> findByService_IdOrderByTopicNameAsc(
            Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaTopicEntity> findByService_IdAndPresentTrueOrderByTopicNameAsc(
            Long serviceId);

    Optional<AivenKafkaTopicEntity> findByService_IdAndTopicName(
            Long serviceId,
            String topicName);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaTopicEntity> findByTopicName(
            String topicName);

    boolean existsByService_IdAndTopicNameAndPresentTrue(
            Long serviceId,
            String topicName);

    long countByService_IdAndPresentTrue(
            Long serviceId);
}