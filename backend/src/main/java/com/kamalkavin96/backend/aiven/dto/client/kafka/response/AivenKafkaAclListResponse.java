package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaAclListResponse(

        List<AivenKafkaAclDto> acl,

        String message,

        List<AivenErrorDto> errors

) {
}