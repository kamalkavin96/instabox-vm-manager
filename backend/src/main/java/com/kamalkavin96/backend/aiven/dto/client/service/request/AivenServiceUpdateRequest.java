package com.kamalkavin96.backend.aiven.dto.client.service.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.service.common.AivenServiceMaintenanceDto;
import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenServiceUpdateRequest(

        @Size(min = 1, max = 256) String cloud,

        @Size(min = 1, max = 128) String plan,

        @PositiveOrZero @JsonProperty("disk_space_mb") Long diskSpaceMb,

        @JsonProperty("termination_protection") Boolean terminationProtection,

        @Valid AivenServiceMaintenanceDto maintenance,

        @Valid @Size(max = 10) @JsonProperty("tech_emails") List<@NotNull AivenProjectTechnicalEmail> techEmails,

        @JsonProperty("user_config") JsonNode userConfig,

        @Size(min = 36, max = 36) @JsonProperty("project_vpc_id") String projectVpcId,

        @Size(min = 36, max = 36) @JsonProperty("cmk_id") String cmkId

) {

    public boolean isEmpty() {

        return cloud == null &&
                plan == null &&
                diskSpaceMb == null &&
                terminationProtection == null &&
                maintenance == null &&
                techEmails == null &&
                userConfig == null &&
                projectVpcId == null &&
                cmkId == null;
    }

    @Override
    public String toString() {

        return "AivenServiceUpdateRequest[" +
                "cloud=" + cloud +
                ", plan=" + plan +
                ", diskSpaceMb=" + diskSpaceMb +
                ", terminationProtection=" +
                terminationProtection +
                "]";
    }
}