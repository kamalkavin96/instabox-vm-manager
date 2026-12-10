package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.kafka.common.AivenKafkaTopicTag;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaTopicDto(

        @JsonProperty("topic_name") String topicName,

        Integer partitions,

        Integer replication,

        String state,

        @JsonProperty("cleanup_policy") String cleanupPolicy,

        @JsonProperty("min_insync_replicas") Integer minInsyncReplicas,

        @JsonProperty("retention_bytes") Long retentionBytes,

        @JsonProperty("retention_hours") Long retentionHours,

        @JsonProperty("remote_storage_enable") Boolean remoteStorageEnabled,

        @JsonProperty("diskless_enable") Boolean disklessEnabled,

        @JsonProperty("owner_user_group_id") String ownerUserGroupId,

        @JsonProperty("topic_description") String topicDescription,

        List<AivenKafkaTopicTag> tags

) {
}