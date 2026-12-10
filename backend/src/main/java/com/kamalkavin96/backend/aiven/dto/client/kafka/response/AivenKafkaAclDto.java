package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaAclDto(

        @JsonProperty("id")
        String aclId,

        String username,

        String topic,

        String permission

) {
}