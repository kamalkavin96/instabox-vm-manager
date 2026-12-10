package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConsumerGroupDto(

        @JsonProperty("group_name") String groupName,

        Long offset

) {
}