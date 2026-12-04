package com.kamalkavin96.backend.messaging.kafka;

import com.kamalkavin96.backend.messaging.EventEnvelope;
import com.kamalkavin96.backend.messaging.EventPublisher;
import com.kamalkavin96.backend.messaging.TopicSchemaRegistry;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaEventPublisher implements EventPublisher {

    private final KafkaTemplate<String, EventEnvelope<Object>> kafkaTemplate;
    private final TopicSchemaRegistry schemaRegistry;

    @Override
    public <T> CompletableFuture<Void> publish(String topic, String eventType, T payload) {
        return publish(topic, null, eventType, payload, Map.of());
    }

    @Override
    public <T> CompletableFuture<Void> publish(
            String topic,
            String key,
            String eventType,
            T payload,
            Map<String, String> headers
    ) {
        EventEnvelope<Object> envelope = EventEnvelope.of(eventType, (Object) payload);
        schemaRegistry.validate(topic, envelope);

        ProducerRecord<String, EventEnvelope<Object>> record =
                new ProducerRecord<>(topic, key, envelope);

        record.headers().add("eventType", eventType.getBytes(StandardCharsets.UTF_8));
        record.headers().add("eventId", envelope.eventId().getBytes(StandardCharsets.UTF_8));
        if (headers != null) {
            headers.forEach((k, v) -> {
                if (k != null && v != null) {
                    record.headers().add(k, v.getBytes(StandardCharsets.UTF_8));
                }
            });
        }

        return kafkaTemplate.send(record)
                .handle((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed publishing eventType={} to topic={}", eventType, topic, ex);
                        throw new IllegalStateException("Kafka publish failed", ex);
                    }
                    log.debug(
                            "Published eventId={} eventType={} to topic={} offset={}",
                            envelope.eventId(),
                            eventType,
                            topic,
                            result.getRecordMetadata().offset()
                    );
                    return null;
                });
    }
}