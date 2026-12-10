package com.kamalkavin96.backend.aiven.repository.kafka;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConsumerGroupEntity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AivenKafkaConsumerGroupRepository
        extends JpaRepository<AivenKafkaConsumerGroupEntity, Long> {

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConsumerGroupEntity> findByService_Id(Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConsumerGroupEntity> findByService_IdAndPresentTrue(Long serviceId);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConsumerGroupEntity> findByService_IdAndGroupNameAndPresentTrue(
            Long serviceId,
            String groupName);

    @EntityGraph(attributePaths = {
            "service",
            "service.project"
    })
    List<AivenKafkaConsumerGroupEntity> findByService_IdAndTopicNameAndPresentTrue(
            Long serviceId,
            String topicName);

    long countByService_IdAndPresentTrue(
            Long serviceId);
}