package com.kamalkavin96.backend.jobengine.sse;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.kamalkavin96.backend.jobengine.dto.internal.JobSseEvent;
import com.kamalkavin96.backend.jobengine.dto.internal.JobSseSubscription;
import com.kamalkavin96.backend.jobengine.dto.response.JobSseStatisticsResponse;
import com.kamalkavin96.backend.jobengine.enums.JobSseEventType;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.properties.JobSseProperties;

import jakarta.annotation.PreDestroy;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@ConditionalOnProperty(
        prefix = "job-engine",
        name = {"enabled", "sse.enabled"},
        havingValue = "true")
public class JobSseConnectionManager {

    private final JobSseProperties properties;

    private final ExecutorService executor;

    private final Object connectionMonitor = new Object();

    private final Map<String, JobSseConnection> connections =
            new ConcurrentHashMap<>();

    private final AtomicLong totalConnections =
            new AtomicLong();

    private final AtomicLong totalDisconnectedConnections =
            new AtomicLong();

    private final AtomicLong totalPublishedEvents =
            new AtomicLong();

    private final AtomicLong totalDeliveredEvents =
            new AtomicLong();

    private final AtomicLong totalFailedDeliveries =
            new AtomicLong();

    private final AtomicLong totalDroppedConnections =
            new AtomicLong();

    private volatile boolean shuttingDown = false;

    public JobSseConnectionManager(

            JobSseProperties properties,

            @Qualifier("jobSseExecutor")
            ExecutorService executor) {

        this.properties = properties;

        this.executor = executor;
    }

    // =====================================================
    // CREATE CONNECTION
    // =====================================================

    public SseEmitter connect(JobSseSubscription subscription) {

        JobSseConnection connection;

        synchronized (connectionMonitor) {

            validateConnection(subscription);

            String connectionId = generateConnectionId();

            SseEmitter emitter = new SseEmitter(

                    properties.getConnectionTimeout().toMillis());

            connection = new JobSseConnection(

                    connectionId,

                    emitter,

                    subscription,

                    properties.getMaxPendingEventsPerConnection());

            emitter.onCompletion(

                    () -> removeConnection(connection));

            emitter.onTimeout(

                    () -> closeConnection(connection));

            emitter.onError(

                    exception -> removeConnection(connection));

            JobSseEvent connectedEvent = JobSseEvent.builder()

                    .eventId(generateEventId())

                    .eventType(JobSseEventType.CONNECTED)

                    .data(Map.of(

                            "connectionId", connectionId,

                            "clientId", subscription.clientId(),

                            "reconnectDelayMs",
                            properties.getReconnectDelay().toMillis()))

                    .timestamp(Instant.now())

                    .build();

            connection.offer(connectedEvent);

            connections.put(connectionId, connection);

            totalConnections.incrementAndGet();
        }

        scheduleWriter(connection);

        log.debug(

                "SSE connection established: connectionId={}, clientId={}",

                connection.getConnectionId(),

                subscription.clientId());

        return connection.getEmitter();
    }

    // =====================================================
    // VALIDATE CONNECTION
    // =====================================================

    private void validateConnection(JobSseSubscription subscription) {

        if (shuttingDown || !properties.isEnabled()) {

            throw new JobEngineException(

                    "SSE_UNAVAILABLE",

                    "SSE service is unavailable");
        }

        if (connections.size() >= properties.getMaxConnections()) {

            throw new JobEngineException(

                    "SSE_CONNECTION_LIMIT_REACHED",

                    "Maximum SSE connections reached");
        }

        long clientConnections = connections.values()

                .stream()

                .filter(connection ->

                        connection.getSubscription()
                                .clientId()
                                .equals(subscription.clientId()))

                .count();

        if (clientConnections
                >= properties.getMaxConnectionsPerClient()) {

            throw new JobEngineException(

                    "SSE_CLIENT_CONNECTION_LIMIT_REACHED",

                    "Maximum SSE connections reached for this client");
        }
    }

    // =====================================================
    // BROADCAST EVENT
    // =====================================================

    public void broadcast(JobSseEvent event) {

        if (event == null || shuttingDown) {
            return;
        }

        totalPublishedEvents.incrementAndGet();

        for (JobSseConnection connection : connections.values()) {

            if (connection.isClosed()) {
                continue;
            }

            if (!connection.getSubscription().matches(event)) {
                continue;
            }

            enqueue(connection, event);
        }
    }

    // =====================================================
    // ENQUEUE EVENT
    // =====================================================

    private void enqueue(

            JobSseConnection connection,

            JobSseEvent event) {

        if (!connection.offer(event)) {

            if (!connection.isClosed()) {

                totalDroppedConnections.incrementAndGet();

                log.warn(

                        "Closing slow SSE connection: connectionId={}",

                        connection.getConnectionId());

                closeConnection(connection);
            }

            return;
        }

        scheduleWriter(connection);
    }

    // =====================================================
    // SCHEDULE CONNECTION WRITER
    // =====================================================

    private void scheduleWriter(JobSseConnection connection) {

        if (!connection.tryStartWriting()) {
            return;
        }

        try {

            executor.execute(

                    () -> writePendingEvents(connection));

        } catch (RejectedExecutionException exception) {

            connection.finishWriting();

            closeConnection(connection);
        }
    }

    // =====================================================
    // WRITE PENDING EVENTS
    // =====================================================

    private void writePendingEvents(JobSseConnection connection) {

        try {

            while (!connection.isClosed()) {

                JobSseEvent event = connection.poll();

                if (event == null) {
                    break;
                }

                connection.getEmitter().send(

                        SseEmitter.event()

                                .id(event.eventId())

                                .name(event.eventType().name())

                                .reconnectTime(
                                        properties.getReconnectDelay()
                                                .toMillis())

                                .data(event, MediaType.APPLICATION_JSON));

                totalDeliveredEvents.incrementAndGet();
            }

        } catch (Exception exception) {

            totalFailedDeliveries.incrementAndGet();

            log.debug(

                    "SSE delivery failed: connectionId={}, reason={}",

                    connection.getConnectionId(),

                    exception.getMessage());

            closeConnection(connection);

        } finally {

            connection.finishWriting();

            if (!connection.isClosed()
                    && connection.hasPendingEvents()) {

                scheduleWriter(connection);
            }
        }
    }

    // =====================================================
    // REMOVE CONNECTION
    // =====================================================

    private boolean removeConnection(JobSseConnection connection) {

        if (!connection.markClosed()) {
            return false;
        }

        connections.remove(

                connection.getConnectionId(),

                connection);

        connection.clearPendingEvents();

        totalDisconnectedConnections.incrementAndGet();

        log.debug(

                "SSE connection removed: connectionId={}",

                connection.getConnectionId());

        return true;
    }

    // =====================================================
    // CLOSE CONNECTION
    // =====================================================

    private void closeConnection(JobSseConnection connection) {

        if (!removeConnection(connection)) {
            return;
        }

        try {

            connection.getEmitter().complete();

        } catch (Exception exception) {

            log.debug(

                    "SSE completion failed: connectionId={}",

                    connection.getConnectionId());
        }
    }

    // =====================================================
    // CONNECTION STATISTICS
    // =====================================================

    public JobSseStatisticsResponse getStatistics() {

        int activeConnections = connections.size();

        return JobSseStatisticsResponse.builder()

                .enabled(properties.isEnabled())

                .activeConnections(activeConnections)

                .maxConnections(properties.getMaxConnections())

                .availableConnections(

                        Math.max(

                                0,

                                properties.getMaxConnections()
                                        - activeConnections))

                .totalConnections(totalConnections.get())

                .totalDisconnectedConnections(
                        totalDisconnectedConnections.get())

                .totalPublishedEvents(totalPublishedEvents.get())

                .totalDeliveredEvents(totalDeliveredEvents.get())

                .totalFailedDeliveries(totalFailedDeliveries.get())

                .totalDroppedConnections(totalDroppedConnections.get())

                .timestamp(Instant.now())

                .build();
    }

    public int getActiveConnections() {

        return connections.size();
    }

    public boolean hasConnections() {

        return !connections.isEmpty();
    }

    public boolean hasMetricsSubscribers() {

        return connections.values()

                .stream()

                .anyMatch(connection ->

                        !connection.isClosed()

                                && connection.getSubscription()
                                        .includeMetrics()

                                && connection.getSubscription()
                                        .jobId() == null

                                && connection.getSubscription()
                                        .provider() == null);
    }

    // =====================================================
    // ID GENERATORS
    // =====================================================

    private String generateConnectionId() {

        return "sse_conn_"
                + UUID.randomUUID().toString().replace("-", "");
    }

    private String generateEventId() {

        return "sse_evt_"
                + UUID.randomUUID().toString().replace("-", "");
    }

    // =====================================================
    // APPLICATION SHUTDOWN
    // =====================================================

    @PreDestroy
    public void shutdown() {

        synchronized (connectionMonitor) {

            shuttingDown = true;
        }

        for (JobSseConnection connection : connections.values()) {

            closeConnection(connection);
        }

        log.info("Job SSE connection manager stopped");
    }
}