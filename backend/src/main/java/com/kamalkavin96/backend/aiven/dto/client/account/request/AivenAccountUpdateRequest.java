package com.kamalkavin96.backend.aiven.dto.client.account.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenAccountUpdateRequest(

        @Size(min = 1, max = 83)
        @JsonProperty("account_name")
        String accountName,

        @Size(min = 36, max = 36)
        @JsonProperty("primary_billing_group_id")
        String primaryBillingGroupId

) {
}