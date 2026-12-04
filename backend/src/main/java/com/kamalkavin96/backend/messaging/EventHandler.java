package com.kamalkavin96.backend.messaging;

import com.fasterxml.jackson.databind.JsonNode;

public interface EventHandler {
    String topic();
    String eventType();
    void handle(EventEnvelope<JsonNode> event) throws Exception;
}