package com.kamalkavin96.backend.aiven.dto.client.account.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenAccountDto(

        @JsonProperty("account_id")
        String accountId,

        @JsonProperty("account_name")
        String accountName,

        @JsonProperty("organization_id")
        String organizationId,

        @JsonProperty("parent_account_id")
        String parentAccountId,

        @JsonProperty("root_account_id")
        String rootAccountId,

        @JsonProperty("tenant_id")
        String tenantId,

        @JsonProperty("account_owner_team_id")
        String accountOwnerTeamId,

        @JsonProperty("primary_billing_group_id")
        String primaryBillingGroupId,

        @JsonProperty("access_source")
        String accessSource,

        @JsonProperty("is_account_member")
        Boolean accountMember,

        @JsonProperty("is_account_owner")
        Boolean accountOwner,

        JsonNode features,

        @JsonProperty("create_time")
        Instant createTime,

        @JsonProperty("update_time")
        Instant updateTime

) {
}