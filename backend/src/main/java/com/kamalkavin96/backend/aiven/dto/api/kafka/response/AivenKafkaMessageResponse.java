package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import java.time.Instant;
import java.util.List;

public record AivenKafkaMessageResponse(

        String topicName,

        int partition,

        long offset,

        Instant timestamp,

        String key,

        String value,

        List<MessageHeader> headers,

        int serializedKeySize,

        int serializedValueSize

) {

    public record MessageHeader(

            String name,

            String valueBase64

    ) {
    }

    @Override
    public String toString() {

        return "AivenKafkaMessageResponse[partition="
                + partition
                + ", offset="
                + offset
                + "]";
    }
}