package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;
import java.util.List;

public record AivenKafkaBrowseResponse(

        String topicName,

        int partition,

        long beginningOffset,

        long endOffset,

        long requestedOffset,

        long nextOffset,

        int messageCount,

        boolean hasMore,

        List<AivenKafkaMessageResponse> messages,

        Instant fetchedAt

) {
}