package com.kamalkavin96.backend.aiven.dto.client.organization.request;

import com.fasterxml.jackson.annotation.JsonInclude;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenOrganizationUpdateRequest(

        @Size(min = 1, max = 83)
        String name,

        @Pattern(regexp = "business|personal")
        String tier

) {
}