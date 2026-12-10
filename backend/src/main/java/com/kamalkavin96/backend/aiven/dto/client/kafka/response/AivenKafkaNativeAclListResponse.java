package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaNativeAclListResponse(

        @JsonProperty("kafka_acl")
        List<AivenKafkaNativeAclDto> kafkaAcl,

        String message,

        List<AivenErrorDto> errors

) {
}