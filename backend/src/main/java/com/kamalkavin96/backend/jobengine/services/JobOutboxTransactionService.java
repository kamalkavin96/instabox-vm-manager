package com.kamalkavin96.backend.jobengine.services;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.dto.internal.JobOutboxClaim;
import com.kamalkavin96.backend.jobengine.dto.internal.JobPublishResult;
import com.kamalkavin96.backend.jobengine.entity.JobOutboxEntity;
import com.kamalkavin96.backend.jobengine.enums.JobOutboxStatus;
import com.kamalkavin96.backend.jobengine.properties.JobEngineProperties;
import com.kamalkavin96.backend.jobengine.repository.JobOutboxRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobOutboxTransactionService {

    private final JobOutboxRepository repository;

    private final JobEngineProperties properties;

    // *********************************************
    // Find Publishable Events
    // *********************************************

    @Transactional(readOnly = true)
    public List<String> findPublishableEventIds() {

        return repository.findPublishableEventIds(

                List.of(
                        JobOutboxStatus.PENDING,
                        JobOutboxStatus.RETRY_SCHEDULED),

                Instant.now(),

                PageRequest.of(
                        0,
                        properties.getOutbox().getBatchSize()));
    }

    // *********************************************
    // Find Expired Publishing Events
    // *********************************************

    @Transactional(readOnly = true)
    public List<String> findExpiredPublishingEventIds() {

        return repository.findExpiredPublishingEventIds(

                JobOutboxStatus.PUBLISHING,

                Instant.now(),

                PageRequest.of(
                        0,
                        properties.getOutbox().getBatchSize()));
    }

    // *********************************************
    // Claim Event
    // *********************************************

    @Transactional
    public Optional<JobOutboxClaim> claim(
            String eventId) {

        Optional<JobOutboxEntity> optional = repository.findByEventIdForUpdate(eventId);

        if (optional.isEmpty()) {
            return Optional.empty();
        }

        JobOutboxEntity event = optional.get();

        Instant now = Instant.now();

        if (!isPublishable(event, now)) {
            return Optional.empty();
        }

        if (event.getAttemptCount() >= event.getMaxAttempts()) {

            markExhausted(
                    event,
                    "Maximum publishing attempts exhausted");

            return Optional.empty();
        }

        // Unique ownership token for this specific claim.
        String publisherId = "pub_" + UUID.randomUUID()
                .toString()
                .replace("-", "");

        Instant leaseUntil = now.plus(
                properties.getOutbox().getLeaseDuration());

        event.setStatus(JobOutboxStatus.PUBLISHING);

        event.setPublisherId(publisherId);

        event.setLeaseUntil(leaseUntil);

        event.setAttemptCount(
                event.getAttemptCount() + 1);

        event.setNextAttemptAt(null);

        repository.save(event);

        return Optional.of(

                JobOutboxClaim.builder()
                        .eventId(event.getEventId())
                        .jobId(event.getJobId())
                        .topic(event.getTopic())
                        .messageKey(event.getMessageKey())
                        .payload(
                                new HashMap<>(
                                        event.getPayload()))
                        .publisherId(publisherId)
                        .attemptNumber(event.getAttemptCount())
                        .leaseUntil(leaseUntil)
                        .build());
    }

    // *********************************************
    // Mark Successfully Published
    // *********************************************

    @Transactional
    public boolean markPublished(
            JobOutboxClaim claim,
            JobPublishResult result) {

        Optional<JobOutboxEntity> optional = repository.findByEventIdForUpdate(
                claim.eventId());

        if (optional.isEmpty()) {
            return false;
        }

        JobOutboxEntity event = optional.get();

        if (!isOwnedBy(event, claim)) {

            log.warn(
                    "Ignoring stale publish result: eventId={}",
                    claim.eventId());

            return false;
        }

        event.setStatus(JobOutboxStatus.PUBLISHED);

        event.setPublishedAt(Instant.now());

        event.setKafkaPartition(result.partition());

        event.setKafkaOffset(result.offset());

        event.setPublisherId(null);

        event.setLeaseUntil(null);

        event.setNextAttemptAt(null);

        event.setErrorMessage(null);

        repository.save(event);

        return true;
    }

    // *********************************************
    // Mark Publishing Failure
    // *********************************************

    @Transactional
    public boolean markFailed(
            JobOutboxClaim claim,
            String errorMessage) {

        Optional<JobOutboxEntity> optional = repository.findByEventIdForUpdate(
                claim.eventId());

        if (optional.isEmpty()) {
            return false;
        }

        JobOutboxEntity event = optional.get();

        if (!isOwnedBy(event, claim)) {

            log.warn(
                    "Ignoring stale publishing failure: eventId={}",
                    claim.eventId());

            return false;
        }

        scheduleRetryOrFail(
                event,
                errorMessage);

        repository.save(event);

        return true;
    }

    // *********************************************
    // Recover Expired Publishing Lease
    // *********************************************

    @Transactional
    public boolean recoverExpiredEvent(
            String eventId) {

        Optional<JobOutboxEntity> optional = repository.findByEventIdForUpdate(eventId);

        if (optional.isEmpty()) {
            return false;
        }

        JobOutboxEntity event = optional.get();

        Instant now = Instant.now();

        if (event.getStatus() != JobOutboxStatus.PUBLISHING) {

            return false;
        }

        if (event.getLeaseUntil() == null
                || event.getLeaseUntil().isAfter(now)) {

            return false;
        }

        scheduleRetryOrFail(
                event,
                "Publishing lease expired; delivery outcome unknown");

        repository.save(event);

        log.warn(
                "Recovered expired outbox event: eventId={}, status={}",
                eventId,
                event.getStatus());

        return true;
    }

    // *********************************************
    // Internal Validation
    // *********************************************

    private boolean isPublishable(
            JobOutboxEntity event,
            Instant now) {

        boolean validStatus = event.getStatus() == JobOutboxStatus.PENDING
                || event.getStatus() == JobOutboxStatus.RETRY_SCHEDULED;

        if (!validStatus) {
            return false;
        }

        return event.getNextAttemptAt() == null
                || !event.getNextAttemptAt().isAfter(now);
    }

    private boolean isOwnedBy(
            JobOutboxEntity event,
            JobOutboxClaim claim) {

        return event.getStatus() == JobOutboxStatus.PUBLISHING

                && claim.publisherId()
                        .equals(event.getPublisherId())

                && claim.attemptNumber()
                        .equals(event.getAttemptCount());
    }

    // *********************************************
    // Retry Management
    // *********************************************

    private void scheduleRetryOrFail(
            JobOutboxEntity event,
            String errorMessage) {

        if (event.getAttemptCount() >= event.getMaxAttempts()) {

            markExhausted(event, errorMessage);

            return;
        }

        Duration delay = calculateRetryDelay(
                event.getAttemptCount());

        event.setStatus(
                JobOutboxStatus.RETRY_SCHEDULED);

        event.setNextAttemptAt(
                Instant.now().plus(delay));

        event.setErrorMessage(
                truncate(errorMessage, 4000));

        event.setPublisherId(null);

        event.setLeaseUntil(null);

        log.warn(
                """
                        Outbox retry scheduled: eventId={}, \
                        attempt={}, delayMs={}
                        """,
                event.getEventId(),
                event.getAttemptCount(),
                delay.toMillis());
    }

    private void markExhausted(
            JobOutboxEntity event,
            String errorMessage) {

        event.setStatus(JobOutboxStatus.FAILED);

        event.setErrorMessage(
                truncate(errorMessage, 4000));

        event.setPublisherId(null);

        event.setLeaseUntil(null);

        event.setNextAttemptAt(null);

        log.error(
                "Outbox publishing exhausted: eventId={}, jobId={}",
                event.getEventId(),
                event.getJobId());
    }

    private Duration calculateRetryDelay(
            int attemptNumber) {

        long initialDelay = properties.getOutbox()
                .getInitialRetryDelay()
                .toMillis();

        long maxDelay = properties.getOutbox()
                .getMaxRetryDelay()
                .toMillis();

        int exponent = Math.min(
                Math.max(0, attemptNumber - 1),
                30);

        double calculatedDelay = initialDelay * Math.pow(2, exponent);

        long delay = (long) Math.min(
                calculatedDelay,
                maxDelay);

        return Duration.ofMillis(delay);
    }

    private String truncate(
            String value,
            int maxLength) {

        if (value == null) {
            return null;
        }

        return value.length() <= maxLength
                ? value
                : value.substring(0, maxLength);
    }
}