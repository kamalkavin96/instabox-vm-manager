package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

public record AivenKafkaPartitionResponse(

        String topicName,

        int partition,

        int leaderId,

        int replicaCount,

        int inSyncReplicaCount,

        long beginningOffset,

        long endOffset,

        long offsetRange

) {
}