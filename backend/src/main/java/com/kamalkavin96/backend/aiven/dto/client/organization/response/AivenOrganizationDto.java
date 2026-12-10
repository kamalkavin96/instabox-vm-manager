package com.kamalkavin96.backend.aiven.dto.client.organization.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenOrganizationDto(

        @JsonProperty("organization_id")
        String organizationId,

        @JsonProperty("organization_name")
        String organizationName,

        @JsonProperty("account_id")
        String accountId,

        @JsonProperty("default_governance_user_group_id")
        String defaultGovernanceUserGroupId,

        String tier,

        @JsonProperty("create_time")
        Instant createTime,

        @JsonProperty("update_time")
        Instant updateTime

) {
}