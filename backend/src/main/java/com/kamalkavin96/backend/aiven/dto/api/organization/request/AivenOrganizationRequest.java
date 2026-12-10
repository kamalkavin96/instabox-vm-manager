package com.kamalkavin96.backend.aiven.dto.api.organization.request;

import com.kamalkavin96.backend.aiven.dto.client.organization.request.AivenOrganizationCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.organization.request.AivenOrganizationUpdateRequest;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AivenOrganizationRequest(

        @Size(min = 1, max = 83)
        String organizationName,

        @Size(min = 36, max = 36)
        String primaryBillingGroupId,

        @Pattern(regexp = "business|personal")
        String tier

) {

    public AivenOrganizationCreateRequest toCreateRequest() {

        return new AivenOrganizationCreateRequest(

                organizationName == null
                        ? null
                        : organizationName.trim(),

                primaryBillingGroupId,

                tier
        );
    }

    public AivenOrganizationUpdateRequest toUpdateRequest() {

        return new AivenOrganizationUpdateRequest(

                organizationName == null
                        ? null
                        : organizationName.trim(),

                tier
        );
    }
}