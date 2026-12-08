package com.kamalkavin96.backend.jobengine.sse;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.kamalkavin96.backend.jobengine.dto.internal.JobSseEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = {"enabled", "sse.enabled"},
        havingValue = "true")
public class JobSseEventListener {

    private final JobSseConnectionManager connectionManager;

    @TransactionalEventListener(

            phase = TransactionPhase.AFTER_COMMIT,

            fallbackExecution = true)
    public void handleEvent(JobSseEvent event) {

        try {

            connectionManager.broadcast(event);

        } catch (RuntimeException exception) {

            log.warn(

                    "SSE notification delivery failed: eventId={}, eventType={}",

                    event.eventId(),

                    event.eventType(),

                    exception);
        }
    }
}