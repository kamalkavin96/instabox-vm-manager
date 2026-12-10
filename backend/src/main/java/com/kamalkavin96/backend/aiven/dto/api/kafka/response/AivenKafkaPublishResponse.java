package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;

public record AivenKafkaPublishResponse(

        String topicName,

        int partition,

        long offset,

        Instant timestamp,

        boolean acknowledged

) {
}