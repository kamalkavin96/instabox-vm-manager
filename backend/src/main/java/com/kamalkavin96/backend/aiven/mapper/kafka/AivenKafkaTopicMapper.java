package com.kamalkavin96.backend.aiven.mapper.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaTopicDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaTopicEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class AivenKafkaTopicMapper {

    private final ObjectMapper objectMapper;

    /**
     * Map the provider topic summary to local inventory.
     */
    public void updateTopic(
            AivenKafkaTopicDto source,
            AivenKafkaTopicEntity target,
            AivenServiceEntity service,
            Instant syncedAt) {

        target.setService(service);

        target.setTopicName(source.topicName());

        target.setPartitions(source.partitions());

        target.setReplication(source.replication());

        target.setState(source.state());

        target.setCleanupPolicy(source.cleanupPolicy());

        target.setMinInsyncReplicas(
                source.minInsyncReplicas());

        target.setRetentionBytes(
                source.retentionBytes());

        target.setRetentionHours(
                source.retentionHours());

        target.setRemoteStorageEnabled(
                source.remoteStorageEnabled());

        target.setDisklessEnabled(
                source.disklessEnabled());

        target.setOwnerUserGroupId(
                source.ownerUserGroupId());

        target.setTopicDescription(
                source.topicDescription());

        target.setTags(
                source.tags() == null
                        ? null
                        : objectMapper.valueToTree(source.tags()));

        target.setPresent(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}