package com.kamalkavin96.backend.aiven.dto.client.project.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;

import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenProjectDto(

                @JsonProperty("project_id") String projectId,

                @JsonProperty("organization_id") String organizationId,

                @JsonProperty("account_id") String accountId,

                @JsonProperty("parent_id") String parentId,

                @JsonProperty("billing_group_id") String billingGroupId,

                @JsonProperty("base_port") Integer basePort,

                Map<String, String> tags,

                Map<String, Boolean> features,

                @JsonProperty("tech_emails") List<AivenProjectTechnicalEmail> techEmails,

                @JsonProperty("end_of_life_extension") Map<String, EndOfLifeExtension> endOfLifeExtension

) {

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record EndOfLifeExtension(

                        @JsonProperty("eol_date") String eolDate,

                        String version

        ) {
        }
}