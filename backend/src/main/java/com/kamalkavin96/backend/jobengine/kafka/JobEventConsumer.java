package com.kamalkavin96.backend.jobengine.kafka;

import java.util.Optional;

import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.processor.JobDispatchSignal;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "job-engine", name = "enabled", havingValue = "true")
public class JobEventConsumer {

    private final ObjectMapper objectMapper;

    private final JobRepository jobRepository;

    private final JobDispatchSignal dispatchSignal;

    @KafkaListener(id = "central-job-consumer", topics = "${job-engine.kafka.ready-topic}", groupId = "${job-engine.kafka.group-id}", concurrency = "${job-engine.kafka.concurrency:2}")
    public void consume(
            ConsumerRecord<String, String> record,
            Acknowledgment acknowledgment) {

        JobEvent event = deserialize(record.value());

        validateEvent(event, record.key());

        log.debug(
                """
                        Job event received: eventId={}, jobId={}, \
                        partition={}, offset={}
                        """,
                event.eventId(),
                event.jobId(),
                record.partition(),
                record.offset());

        Optional<JobEntity> optional = jobRepository.findByJobId(
                event.jobId());

        if (optional.isEmpty()) {

            throw new IllegalArgumentException(
                    "Job referenced by Kafka event does not exist");
        }

        JobEntity job = optional.get();

        validateJobIdentity(event, job);

        if (job.getStatus().isTerminal()) {

            log.debug(
                    "Ignoring event for terminal job: jobId={}, status={}",
                    job.getJobId(),
                    job.getStatus());

            acknowledgment.acknowledge();

            return;
        }

        if (job.getStatus().isExecutable()) {

            dispatchSignal.signal(
                    job.getJobId());

        } else {

            log.debug(
                    "Job is not currently executable: jobId={}, status={}",
                    job.getJobId(),
                    job.getStatus());
        }

        // Job is already durably persisted in PostgreSQL.
        // Phase 5 dispatcher will independently scan due jobs.
        acknowledgment.acknowledge();

        log.debug(
                "Kafka event acknowledged: eventId={}, jobId={}",
                event.eventId(),
                event.jobId());
    }

    // *********************************************
    // Deserialize Kafka Message
    // *********************************************

    private JobEvent deserialize(String message) {

        if (message == null || message.isBlank()) {

            throw new IllegalArgumentException(
                    "Kafka job event payload is empty");
        }

        try {

            return objectMapper.readValue(
                    message,
                    JobEvent.class);

        } catch (Exception exception) {

            throw new IllegalArgumentException(
                    "Invalid Kafka job event payload",
                    exception);
        }
    }

    // *********************************************
    // Validate Kafka Event
    // *********************************************

    private void validateEvent(
            JobEvent event,
            String messageKey) {

        if (event == null
                || isBlank(event.eventId())
                || isBlank(event.jobId())
                || isBlank(event.jobType())
                || isBlank(event.provider())
                || event.jobVersion() == null
                || event.jobVersion() < 1
                || event.eventType() == null
                || event.createdAt() == null) {

            throw new IllegalArgumentException(
                    "Kafka job event contains missing or invalid fields");
        }

        if (!event.jobId().equals(messageKey)) {

            throw new IllegalArgumentException(
                    "Kafka message key does not match job ID");
        }
    }

    private void validateJobIdentity(
            JobEvent event,
            JobEntity job) {

        if (!event.jobType().equals(job.getJobType())
                || !event.jobVersion().equals(job.getJobVersion())
                || !event.provider().equals(job.getProvider())) {

            throw new IllegalArgumentException(
                    "Kafka event does not match persisted job identity");
        }
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }
}