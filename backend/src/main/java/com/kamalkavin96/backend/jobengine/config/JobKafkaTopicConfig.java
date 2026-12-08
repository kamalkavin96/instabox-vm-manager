package com.kamalkavin96.backend.jobengine.config;

import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

import lombok.RequiredArgsConstructor;

import org.apache.kafka.clients.admin.NewTopic;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.kafka.config.TopicBuilder;

@Configuration
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true", matchIfMissing = true)
public class JobKafkaTopicConfig {

    private final JobEngineProperties properties;

    @Bean
    public NewTopic jobReadyTopic() {

        return TopicBuilder
                .name(properties.getKafka().getReadyTopic())
                .partitions(properties.getKafka().getPartitions())
                .replicas(properties.getKafka().getReplicationFactor())
                .build();
    }

    @Bean
    public NewTopic jobDeadLetterTopic() {

        return TopicBuilder
                .name(properties.getKafka().getDeadLetterTopic())
                .partitions(properties.getKafka().getPartitions())
                .replicas(properties.getKafka().getReplicationFactor())
                .build();
    }
}