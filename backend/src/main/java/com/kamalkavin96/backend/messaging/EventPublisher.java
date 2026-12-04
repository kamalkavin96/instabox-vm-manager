package com.kamalkavin96.backend.messaging;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

public interface EventPublisher {

    <T> CompletableFuture<Void> publish(String topic, String eventType, T payload);

    <T> CompletableFuture<Void> publish(
            String topic,
            String key,
            String eventType,
            T payload,
            Map<String, String> headers
    );
}