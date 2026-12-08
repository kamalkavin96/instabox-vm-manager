package com.kamalkavin96.backend.jobengine.scheduler;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.dto.internal.JobOutboxClaim;
import com.kamalkavin96.backend.jobengine.dto.internal.JobPublishResult;
import com.kamalkavin96.backend.jobengine.kafka.JobEventProducer;
import com.kamalkavin96.backend.jobengine.services.JobOutboxTransactionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnExpression("${job-engine.enabled:true} "
        + "&& ${job-engine.outbox.enabled:true}")
public class JobOutboxPublisher {

    private final JobOutboxTransactionService transactionService;

    private final JobEventProducer eventProducer;

    private final AtomicBoolean publishing = new AtomicBoolean(false);

    // *********************************************
    // Publish Pending Outbox Events
    // *********************************************

    @Scheduled(fixedDelayString = "${job-engine.outbox.interval:1s}", initialDelayString = "2s")
    public void publishPendingEvents() {

        if (!publishing.compareAndSet(false, true)) {
            return;
        }

        try {

            recoverExpiredEvents();

            List<String> eventIds = transactionService
                    .findPublishableEventIds();

            if (eventIds.isEmpty()) {
                return;
            }

            log.debug(
                    "Found {} publishable outbox events",
                    eventIds.size());

            for (String eventId : eventIds) {

                if (Thread.currentThread().isInterrupted()) {
                    break;
                }

                try {

                    publishEvent(eventId);

                } catch (Exception exception) {

                    log.error(
                            "Outbox processing error: eventId={}",
                            eventId,
                            exception);
                }
            }

        } catch (Exception exception) {

            log.error(
                    "Outbox publisher scan failed",
                    exception);

        } finally {

            publishing.set(false);
        }
    }

    // *********************************************
    // Publish Individual Event
    // *********************************************

    private void publishEvent(String eventId) {

        Optional<JobOutboxClaim> optional = transactionService.claim(eventId);

        if (optional.isEmpty()) {
            return;
        }

        JobOutboxClaim claim = optional.get();

        JobPublishResult result;

        try {

            result = eventProducer.publish(claim);

        } catch (InterruptedException exception) {

            // Leave the claim recoverable after lease expiry.
            Thread.currentThread().interrupt();

            log.warn(
                    "Outbox publishing interrupted: eventId={}",
                    claim.eventId());

            return;

        } catch (Exception exception) {

            log.warn(
                    "Kafka publishing failed: eventId={}, errorType={}",
                    claim.eventId(),
                    exception.getClass().getSimpleName());

            transactionService.markFailed(
                    claim,
                    exception.getClass().getSimpleName()
                            + ": Kafka publishing failed");

            return;
        }

        // Kafka acknowledged the message.
        // Persist the result in a separate DB transaction.
        try {

            transactionService.markPublished(
                    claim,
                    result);

        } catch (Exception exception) {

            // Kafka may already contain the message.
            // Lease recovery may publish it again.
            log.error(
                    """
                            Kafka acknowledged event, but database \
                            update failed: eventId={}
                            """,
                    claim.eventId(),
                    exception);
        }
    }

    // *********************************************
    // Recover Interrupted Publishing
    // *********************************************

    private void recoverExpiredEvents() {

        List<String> expiredEventIds = transactionService
                .findExpiredPublishingEventIds();

        for (String eventId : expiredEventIds) {

            try {

                transactionService.recoverExpiredEvent(
                        eventId);

            } catch (Exception exception) {

                log.error(
                        "Outbox recovery failed: eventId={}",
                        eventId,
                        exception);
            }
        }
    }

    public boolean isPublishing() {

        return publishing.get();
    }
}