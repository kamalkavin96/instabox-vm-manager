package com.kamalkavin96.backend.aiven.dto.client.response;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AivenProjectListResponse {

    @JsonProperty("projects")
    private List<ProjectDetails> projects;

    @JsonProperty("total_project_count")
    private Integer totalProjectCount;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ProjectDetails {

        @JsonProperty("account_id")
        private String accountId;

        @JsonProperty("base_port")
        private Integer basePort;

        @JsonProperty("billing_group_id")
        private String billingGroupId;

        @JsonProperty("parent_id")
        private String parentId;

        @JsonProperty("project_id")
        private String projectId;

        @JsonProperty("end_of_life_extension")
        private Map<String, Object> endOfLifeExtension;

        @JsonProperty("tags")
        private Map<String, String> tags;

        @JsonProperty("tech_emails")
        private List<String> techEmails;
    }
}