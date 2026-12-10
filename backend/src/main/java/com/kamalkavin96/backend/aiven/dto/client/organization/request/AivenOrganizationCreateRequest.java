package com.kamalkavin96.backend.aiven.dto.client.organization.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenOrganizationCreateRequest(

        @NotBlank
        @Size(max = 83)
        @JsonProperty("organization_name")
        String organizationName,

        @Size(min = 36, max = 36)
        @JsonProperty("primary_billing_group_id")
        String primaryBillingGroupId,

        @NotBlank
        @Pattern(regexp = "business|personal")
        String tier

) {
}