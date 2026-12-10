package com.kamalkavin96.backend.aiven.dto.api.kafka.response;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaConsumerGroupEntity;

import java.math.BigInteger;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

public record AivenKafkaConsumerGroupResponse(

        Long serviceId,

        String organizationId,

        String projectId,

        String serviceName,

        String groupName,

        int topicCount,

        int partitionCount,

        int unknownLagPartitions,

        BigInteger totalLag,

        boolean lagComplete,

        boolean present,

        Instant syncedAt,

        List<AivenKafkaConsumerOffsetResponse> offsets

) {

    public static AivenKafkaConsumerGroupResponse from(
            List<AivenKafkaConsumerGroupEntity> entities) {

        if (entities == null || entities.isEmpty()) {

            throw new IllegalArgumentException(
                    "Consumer group records are required"
            );
        }

        var first = entities.getFirst();

        var service = first.getService();

        var project = service.getProject();

        var active = entities.stream()
                .filter(AivenKafkaConsumerGroupEntity::isPresent)
                .toList();

        int unknownLagPartitions = (int) active.stream()
                .filter(entity -> entity.getConsumerLag() == null)
                .count();

        BigInteger totalLag = active.stream()

                .map(AivenKafkaConsumerGroupEntity::getConsumerLag)

                .filter(value -> value != null)

                .map(BigInteger::valueOf)

                .reduce(
                        BigInteger.ZERO,
                        BigInteger::add
                );

        boolean lagComplete =
                !active.isEmpty()
                        && unknownLagPartitions == 0;

        int topicCount = (int) active.stream()

                .map(AivenKafkaConsumerGroupEntity::getTopicName)

                .distinct()

                .count();

        Instant syncedAt = entities.stream()

                .map(AivenKafkaConsumerGroupEntity::getSyncedAt)

                .filter(value -> value != null)

                .max(Comparator.naturalOrder())

                .orElse(null);

        var offsets = entities.stream()

                .map(AivenKafkaConsumerOffsetResponse::from)

                .sorted(
                        Comparator
                                .comparing(
                                        AivenKafkaConsumerOffsetResponse::topicName
                                )
                                .thenComparing(
                                        AivenKafkaConsumerOffsetResponse::partition
                                )
                )

                .toList();

        return new AivenKafkaConsumerGroupResponse(

                service.getId(),

                project.getOrganizationId(),

                project.getProjectId(),

                service.getServiceName(),

                first.getGroupName(),

                topicCount,

                active.size(),

                unknownLagPartitions,

                active.isEmpty()
                        || unknownLagPartitions == active.size()
                        ? null
                        : totalLag,

                lagComplete,

                !active.isEmpty(),

                syncedAt,

                offsets
        );
    }
}