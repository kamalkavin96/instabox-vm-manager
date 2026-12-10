package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConsumerPartitionDto(

        Integer partition,

        @JsonProperty("earliest_offset")
        Long earliestOffset,

        @JsonProperty("latest_offset")
        Long latestOffset,

        @JsonProperty("consumer_groups")
        List<AivenKafkaConsumerGroupDto> consumerGroups

) {
}