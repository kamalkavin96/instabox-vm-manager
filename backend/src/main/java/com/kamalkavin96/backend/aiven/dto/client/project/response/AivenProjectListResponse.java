package com.kamalkavin96.backend.aiven.dto.client.project.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenProjectListResponse(

        List<AivenProjectDto> projects,

        @JsonProperty("total_project_count")
        Integer totalProjectCount,

        String message,

        List<AivenErrorDto> errors

) {
}