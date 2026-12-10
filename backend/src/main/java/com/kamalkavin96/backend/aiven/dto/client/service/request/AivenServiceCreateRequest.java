package com.kamalkavin96.backend.aiven.dto.client.service.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.service.common.AivenServiceMaintenanceDto;
import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenServiceCreateRequest(

        @NotBlank @Size(max = 64) @JsonProperty("service_name") String serviceName,

        @NotBlank @Size(max = 64) @JsonProperty("service_type") String serviceType,

        @NotBlank @Size(max = 128) String plan,

        @Size(max = 256) String cloud,

        @PositiveOrZero @JsonProperty("disk_space_mb") Long diskSpaceMb,

        @JsonProperty("termination_protection") Boolean terminationProtection,

        @Valid AivenServiceMaintenanceDto maintenance,

        Map<String, String> tags,

        @Valid @Size(max = 10) @JsonProperty("tech_emails") List<@NotNull AivenProjectTechnicalEmail> techEmails,

        @JsonProperty("user_config") JsonNode userConfig,

        @Size(min = 36, max = 36) @JsonProperty("project_vpc_id") String projectVpcId,

        @Size(min = 36, max = 36) @JsonProperty("cmk_id") String cmkId

) {

    @Override
    public String toString() {

        return "AivenServiceCreateRequest[" +
                "serviceName=" + serviceName +
                ", serviceType=" + serviceType +
                ", plan=" + plan +
                ", cloud=" + cloud +
                "]";
    }
}