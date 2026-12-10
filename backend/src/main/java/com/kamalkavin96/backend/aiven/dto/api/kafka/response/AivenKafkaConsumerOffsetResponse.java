package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConsumerGroupEntity;

import java.time.Instant;

public record AivenKafkaConsumerOffsetResponse(

        String topicName,

        Integer partition,

        Long committedOffset,

        Long earliestOffset,

        Long latestOffset,

        Long consumerLag,

        boolean offsetOutOfRange,

        boolean present,

        Instant lastSeenAt,

        Instant syncedAt

) {

    public static AivenKafkaConsumerOffsetResponse from(
            AivenKafkaConsumerGroupEntity entity) {

        Long committed = entity.getCommittedOffset();

        Long earliest = entity.getEarliestOffset();

        Long latest = entity.getLatestOffset();

        boolean outOfRange = committed != null
                && committed >= 0
                && ((earliest != null
                        && earliest >= 0
                        && committed < earliest)

                        || (latest != null
                                && latest >= 0
                                && committed > latest));

        return new AivenKafkaConsumerOffsetResponse(

                entity.getTopicName(),

                entity.getPartitionNumber(),

                committed,

                earliest,

                latest,

                entity.getConsumerLag(),

                outOfRange,

                entity.isPresent(),

                entity.getLastSeenAt(),

                entity.getSyncedAt());
    }
}