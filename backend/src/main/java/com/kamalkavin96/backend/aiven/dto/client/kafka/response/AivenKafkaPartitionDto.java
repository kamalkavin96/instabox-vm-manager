package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaPartitionDto(

        Integer partition,

        Integer isr,

        Long size,

        @JsonProperty("remote_size")
        Long remoteSize,

        @JsonProperty("earliest_offset")
        Long earliestOffset,

        @JsonProperty("latest_offset")
        Long latestOffset,

        @JsonProperty("consumer_groups")
        List<ConsumerGroup> consumerGroups,

        @JsonProperty("share_groups")
        List<ShareGroup> shareGroups

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ConsumerGroup(

            @JsonProperty("group_name")
            String groupName,

            Long offset

    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ShareGroup(

            @JsonProperty("group_name")
            String groupName,

            Long lag,

            @JsonProperty("start_offset")
            Long startOffset

    ) {
    }
}