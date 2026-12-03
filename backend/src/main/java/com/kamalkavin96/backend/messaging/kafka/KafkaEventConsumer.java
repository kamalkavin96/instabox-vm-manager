package com.kamalkavin96.backend.messaging.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kamalkavin96.backend.messaging.EventEnvelope;
import com.kamalkavin96.backend.messaging.EventHandler;
import com.kamalkavin96.backend.messaging.TopicSchemaRegistry;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import org.apache.kafka.common.TopicPartition;
import org.springframework.kafka.listener.ConsumerSeekAware;
import org.springframework.kafka.listener.ConsumerSeekAware.ConsumerSeekCallback;

@Slf4j
@Component
public class KafkaEventConsumer {

    private final List<EventHandler> handlers;
    private final TopicSchemaRegistry schemaRegistry;
    private final ObjectMapper objectMapper;
    private final Executor eventConsumerExecutor;

    public KafkaEventConsumer(
            List<EventHandler> handlers,
            TopicSchemaRegistry schemaRegistry,
            ObjectMapper objectMapper,
            @Qualifier("eventConsumerExecutor") Executor eventConsumerExecutor) {
        this.handlers = handlers;
        this.schemaRegistry = schemaRegistry;
        this.objectMapper = objectMapper;
        this.eventConsumerExecutor = eventConsumerExecutor;
    }

    @KafkaListener(topics = "#{'${app.messaging.consumer.topics:instabox.events}'.split('\\s*,\\s*')}", groupId = "${spring.kafka.consumer.group-id:instabox.events-consumer}")
    public void onMessage(ConsumerRecord<String, Object> record) {
        String topic = record.topic();
        Object rawValue = record.value();
        if (rawValue == null) {
            log.warn(
                    "Received null payload on topic={} partition={} offset={}",
                    topic,
                    record.partition(),
                    record.offset());
            return;
        }

        EventEnvelope<JsonNode> envelope = toEnvelope(rawValue);
        schemaRegistry.validate(topic, envelope);

        log.info(
                "Consumed message topic={} partition={} offset={} eventId={} eventType={} payload={}",
                topic,
                record.partition(),
                record.offset(),
                envelope.eventId(),
                envelope.eventType(),
                envelope.payload());

        List<EventHandler> matchingHandlers = handlers.stream()
                .filter(h -> h.topic().equals(topic))
                .filter(h -> h.eventType().equals(envelope.eventType()))
                .toList();

        if (matchingHandlers.isEmpty()) {
            log.warn("No handler registered for topic={} eventType={}", topic, envelope.eventType());
            return;
        }

        for (EventHandler handler : matchingHandlers) {
            CompletableFuture.runAsync(() -> {
                try {
                    handler.handle(envelope);
                } catch (Exception ex) {
                    log.error(
                            "Async handler failed for eventId={} eventType={} on topic={}",
                            envelope.eventId(),
                            envelope.eventType(),
                            topic,
                            ex);
                }
            }, eventConsumerExecutor);
        }
    }

    private EventEnvelope<JsonNode> toEnvelope(Object rawValue) {
        if (rawValue instanceof EventEnvelope<?> env) {
            JsonNode payloadNode = objectMapper.convertValue(env.payload(), JsonNode.class);
            return new EventEnvelope<>(
                    env.eventId(),
                    env.eventType(),
                    env.occurredAt() != null ? env.occurredAt() : Instant.now(),
                    payloadNode);
        }

        JsonNode node = (rawValue instanceof JsonNode jn)
                ? jn
                : objectMapper.convertValue(rawValue, JsonNode.class);

        if (node.has("payload") && node.has("eventType")) {
            return new EventEnvelope<>(
                    node.path("eventId").asText(""),
                    node.path("eventType").asText(""),
                    node.hasNonNull("occurredAt")
                            ? objectMapper.convertValue(node.get("occurredAt"), Instant.class)
                            : Instant.now(),
                    node.get("payload"));
        }

        String eventType = node.path("eventType").asText("");
        return EventEnvelope.of(eventType, node);
    }


    public void onPartitionsAssigned(Collection<TopicPartition> assignments, ConsumerSeekCallback callback) {
        assignments.forEach(tp -> callback.seekToBeginning(tp.topic(), tp.partition()));
    }
}