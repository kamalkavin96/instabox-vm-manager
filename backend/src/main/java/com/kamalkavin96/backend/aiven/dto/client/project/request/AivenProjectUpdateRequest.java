package com.kamalkavin96.backend.aiven.dto.client.project.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenProjectUpdateRequest(

        @Size(min = 1, max = 63)
        @JsonProperty("project_name")
        String projectName,

        @Size(min = 1)
        @JsonProperty("billing_group_id")
        String billingGroupId,

        @JsonProperty("parent_id")
        String parentId,

        @Min(10000)
        @Max(30000)
        @JsonProperty("base_port")
        Integer basePort,

        Map<String, String> tags,

        @Valid
        @Size(max = 10)
        @JsonProperty("tech_emails")
        List<AivenProjectTechnicalEmail> techEmails

) {
}