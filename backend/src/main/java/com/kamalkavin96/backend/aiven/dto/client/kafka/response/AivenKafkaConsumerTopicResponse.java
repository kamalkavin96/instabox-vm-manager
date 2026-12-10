package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConsumerTopicResponse(

        Topic topic,

        String message,

        List<AivenErrorDto> errors

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Topic(

            @JsonProperty("topic_name")
            String topicName,

            List<AivenKafkaConsumerPartitionDto> partitions

    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TopicList(

            List<TopicSummary> topics,

            String message,

            List<AivenErrorDto> errors

    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TopicSummary(

            @JsonProperty("topic_name")
            String topicName,

            String state

    ) {
    }
}