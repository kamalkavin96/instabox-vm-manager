package com.kamalkavin96.backend.jobengine.kafka;

import java.util.concurrent.TimeUnit;

import org.apache.kafka.clients.producer.RecordMetadata;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.dto.internal.JobOutboxClaim;
import com.kamalkavin96.backend.jobengine.dto.internal.JobPublishResult;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobEventProducer {

    private final KafkaTemplate<String, String> kafkaTemplate;

    private final ObjectMapper objectMapper;

    private final JobEngineProperties properties;

    public JobPublishResult publish(
            JobOutboxClaim claim) throws Exception {

        String message = objectMapper.writeValueAsString(
                claim.payload());

        log.debug(
                "Publishing job event: eventId={}, jobId={}, topic={}",
                claim.eventId(),
                claim.jobId(),
                claim.topic());

        SendResult<String, String> result = kafkaTemplate
                .send(
                        claim.topic(),
                        claim.messageKey(),
                        message)
                .get(
                        properties.getOutbox()
                                .getPublishTimeout()
                                .toMillis(),

                        TimeUnit.MILLISECONDS);

        RecordMetadata metadata = result.getRecordMetadata();

        log.info(
                """
                        Job event published: eventId={}, jobId={}, \
                        topic={}, partition={}, offset={}
                        """,
                claim.eventId(),
                claim.jobId(),
                metadata.topic(),
                metadata.partition(),
                metadata.offset());

        return JobPublishResult.builder()
                .topic(metadata.topic())
                .partition(metadata.partition())
                .offset(metadata.offset())
                .timestamp(metadata.timestamp())
                .build();
    }
}