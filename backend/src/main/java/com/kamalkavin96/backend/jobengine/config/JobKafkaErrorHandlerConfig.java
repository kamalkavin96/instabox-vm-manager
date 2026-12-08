package com.kamalkavin96.backend.jobengine.config;

import java.time.Duration;

import org.apache.kafka.common.TopicPartition;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Configuration
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobKafkaErrorHandlerConfig {

    @Bean
    public CommonErrorHandler jobKafkaErrorHandler(

            KafkaTemplate<String, String> kafkaTemplate,

            JobEngineProperties properties) {

        // *********************************************
        // Dead Letter Topic Publisher
        // *********************************************

        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(

                kafkaTemplate,

                (record, exception) -> new TopicPartition(
                        properties.getKafka()
                                .getDeadLetterTopic(),
                        -1));

        recoverer.setFailIfSendResultIsError(true);

        recoverer.setWaitForSendResultTimeout(
                Duration.ofSeconds(15));

        // *********************************************
        // Consumer Retry Policy
        // *********************************************

        FixedBackOff backOff = new FixedBackOff(
                2000L,
                3L);

        DefaultErrorHandler errorHandler = new DefaultErrorHandler(
                recoverer,
                backOff);

        // Invalid messages should not be retried.
        errorHandler.addNotRetryableExceptions(
                IllegalArgumentException.class);

        // Commit recovered records after successful DLT delivery.
        // Requires MANUAL_IMMEDIATE acknowledgment mode.
        errorHandler.setCommitRecovered(true);

        errorHandler.setAckAfterHandle(true);

        log.info(
                "Job Kafka error handler initialized: dlt={}",
                properties.getKafka().getDeadLetterTopic());

        return errorHandler;
    }
}