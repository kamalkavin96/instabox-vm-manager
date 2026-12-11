package com.kamalkavin96.backend.aiven.dto.client.response;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AivenOrganizationListResponse {

    @JsonProperty("organizations")
    private List<OrganizationDetails> organizations;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class OrganizationDetails {

        @JsonProperty("account_id")
        private String accountId;

        @JsonProperty("organization_id")
        private String organizationId;

        @JsonProperty("organization_name")
        private String organizationName;

        @JsonProperty("tier")
        private String tier;

        @JsonProperty("create_time")
        private Instant createTime;

        @JsonProperty("update_time")
        private Instant updateTime;
    }
}