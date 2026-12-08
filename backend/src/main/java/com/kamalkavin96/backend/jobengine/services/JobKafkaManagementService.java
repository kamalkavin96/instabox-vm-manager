package com.kamalkavin96.backend.jobengine.services;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.config.KafkaListenerEndpointRegistry;
import org.springframework.kafka.listener.ConcurrentMessageListenerContainer;
import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "job-engine",
        name = "enabled",
        havingValue = "true")
public class JobKafkaManagementService {

    private static final String LISTENER_ID =
            "central-job-consumer";

    private final KafkaListenerEndpointRegistry registry;

    // =====================================================
    // CURRENT CONCURRENCY
    // =====================================================

    public synchronized int getConcurrency() {

        return getContainer().getConcurrency();
    }

    // =====================================================
    // UPDATE CONCURRENCY
    // =====================================================

    public synchronized void updateConcurrency(
            int concurrency) {

        var container = getContainer();

        int previousConcurrency =
                container.getConcurrency();

        if (previousConcurrency == concurrency) {
            return;
        }

        boolean wasRunning = container.isRunning();

        try {

            if (wasRunning) {

                CompletableFuture<Void> stopped =
                        new CompletableFuture<>();

                container.stop(
                        () -> stopped.complete(null));

                stopped.get(
                        30,
                        TimeUnit.SECONDS);
            }

            container.setConcurrency(concurrency);

            if (wasRunning) {
                container.start();
            }

            log.info(
                    "Kafka consumer concurrency updated: "
                            + "previous={}, current={}",

                    previousConcurrency,

                    concurrency);

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new JobEngineException(

                    "KAFKA_RECONFIGURATION_INTERRUPTED",

                    "Kafka listener reconfiguration interrupted",

                    exception);

        } catch (Exception exception) {

            log.error(
                    "Kafka consumer reconfiguration failed",
                    exception);

            throw new JobEngineException(

                    "KAFKA_RECONFIGURATION_FAILED",

                    "Unable to update Kafka consumer concurrency",

                    exception);
        }
    }

    // =====================================================
    // LISTENER CONTAINER
    // =====================================================

    private ConcurrentMessageListenerContainer<?, ?>
            getContainer() {

        var container =
                registry.getListenerContainer(LISTENER_ID);

        if (!(container instanceof
                ConcurrentMessageListenerContainer<?, ?> concurrent)) {

            throw new JobEngineException(

                    "KAFKA_LISTENER_UNAVAILABLE",

                    "Central job Kafka listener is unavailable");
        }

        return concurrent;
    }
}