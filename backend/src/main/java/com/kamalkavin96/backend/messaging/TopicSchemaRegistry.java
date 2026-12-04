package com.kamalkavin96.backend.messaging;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class TopicSchemaRegistry {

    private final ObjectMapper objectMapper;
    private final Map<String, TopicSchemaRule> schemasByTopic = new ConcurrentHashMap<>();

    public record TopicSchemaRule(
            String topic,
            Set<String> allowedEventTypes,
            Set<String> requiredPayloadFields
    ) {}

    public void register(TopicSchemaRule rule) {
        schemasByTopic.put(rule.topic(), rule);
    }

    public void validate(String topic, EventEnvelope<?> envelope) {
        if (envelope == null) {
            throw new IllegalArgumentException("Event envelope cannot be null");
        }
        if (envelope.eventType() == null || envelope.eventType().isBlank()) {
            throw new IllegalArgumentException("eventType is required");
        }
        if (envelope.payload() == null) {
            throw new IllegalArgumentException("payload is required");
        }

        TopicSchemaRule rule = schemasByTopic.get(topic);
        if (rule == null) {
            return; // Optional: reject if strict mode is enabled
        }

        if (rule.allowedEventTypes() != null && !rule.allowedEventTypes().isEmpty()
                && !rule.allowedEventTypes().contains(envelope.eventType())) {
            throw new IllegalArgumentException(
                    "Disallowed eventType '" + envelope.eventType() + "' for topic '" + topic + "'"
            );
        }

        JsonNode payloadNode = objectMapper.valueToTree(envelope.payload());
        if (rule.requiredPayloadFields() != null) {
            for (String field : rule.requiredPayloadFields()) {
                JsonNode val = payloadNode.get(field);
                if (val == null || val.isNull() || val.asText().isBlank()) {
                    throw new IllegalArgumentException(
                            "Missing required payload field '" + field + "' for topic '" + topic + "'"
                    );
                }
            }
        }
    }
}