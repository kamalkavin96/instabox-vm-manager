package com.kamalkavin96.backend.aiven.dto.client.organization.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenOrganizationListResponse(

        List<AivenOrganizationDto> organizations,

        String message,

        List<AivenErrorDto> errors

) {
}