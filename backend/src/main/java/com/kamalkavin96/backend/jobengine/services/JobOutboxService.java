package com.kamalkavin96.backend.jobengine.services;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.entity.JobOutboxEntity;
import com.kamalkavin96.backend.jobengine.enums.JobEventType;
import com.kamalkavin96.backend.jobengine.enums.JobOutboxStatus;
import com.kamalkavin96.backend.jobengine.kafka.JobEvent;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobOutboxRepository;
import com.kamalkavin96.backend.jobengine.utils.JobIdGenerator;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class JobOutboxService {

    private final JobOutboxRepository repository;

    private final JobEngineProperties properties;

    @Transactional(propagation = Propagation.MANDATORY)
    public JobOutboxEntity enqueue(
            JobEntity job,
            JobEventType eventType,
            Instant availableAt
    ) {

        Instant now = Instant.now();

        JobEvent event = JobEvent.builder()
                .eventId(JobIdGenerator.generateEventId())
                .jobId(job.getJobId())
                .jobType(job.getJobType())
                .jobVersion(job.getJobVersion())
                .provider(job.getProvider())
                .eventType(eventType)
                .correlationId(job.getCorrelationId())
                .createdAt(now)
                .build();

        JobOutboxEntity outbox = JobOutboxEntity.builder()
                .eventId(event.eventId())
                .jobId(job.getJobId())
                .eventType(eventType)
                .topic(properties.getKafka().getReadyTopic())
                .messageKey(job.getJobId())
                .payload(toPayload(event))
                .status(JobOutboxStatus.PENDING)
                .attemptCount(0)
                .maxAttempts(
                        properties.getOutbox().getMaxAttempts()
                )
                .nextAttemptAt(
                        availableAt == null ? now : availableAt
                )
                .build();

        return repository.save(outbox);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public JobOutboxEntity enqueue(
            JobEntity job,
            JobEventType eventType
    ) {

        return enqueue(
                job,
                eventType,
                Instant.now()
        );
    }

    private Map<String, Object> toPayload(JobEvent event) {

        Map<String, Object> payload = new HashMap<>();

        payload.put("eventId", event.eventId());
        payload.put("jobId", event.jobId());
        payload.put("jobType", event.jobType());
        payload.put("jobVersion", event.jobVersion());
        payload.put("provider", event.provider());
        payload.put("eventType", event.eventType().name());
        payload.put("correlationId", event.correlationId());
        payload.put("createdAt", event.createdAt().toString());

        return payload;
    }
}