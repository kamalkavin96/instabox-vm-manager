package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.kafka.common.AivenKafkaTopicTag;

import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaTopicDetailsDto(

        @JsonProperty("topic_name")
        String topicName,

        List<AivenKafkaPartitionDto> partitions,

        Integer replication,

        String state,

        @JsonProperty("cleanup_policy")
        String cleanupPolicy,

        @JsonProperty("min_insync_replicas")
        Integer minInsyncReplicas,

        @JsonProperty("retention_bytes")
        Long retentionBytes,

        @JsonProperty("retention_hours")
        Long retentionHours,

        @JsonProperty("owner_user_group_id")
        String ownerUserGroupId,

        @JsonProperty("topic_description")
        String topicDescription,

        List<AivenKafkaTopicTag> tags,

        JsonNode config

) {

    public Integer partitionCount() {

        return partitions == null
                ? null
                : partitions.size();
    }
}