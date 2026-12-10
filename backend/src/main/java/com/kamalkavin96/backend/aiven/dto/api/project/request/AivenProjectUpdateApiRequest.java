package com.kamalkavin96.backend.aiven.dto.api.project.request;

import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;
import com.kamalkavin96.backend.aiven.dto.client.project.request.AivenProjectUpdateRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;
import java.util.Map;

public record AivenProjectUpdateApiRequest(

        @Size(min = 1, max = 63)
        String projectName,

        @Size(min = 1)
        String billingGroupId,

        String parentId,

        @Min(10000)
        @Max(30000)
        Integer basePort,

        Map<String, String> tags,

        @Valid
        @Size(max = 10)
        List<@NotNull AivenProjectTechnicalEmail> techEmails

) {

    public AivenProjectUpdateRequest toClientRequest() {

        return new AivenProjectUpdateRequest(

                projectName == null
                        ? null
                        : projectName.trim(),

                billingGroupId == null
                        ? null
                        : billingGroupId.trim(),

                parentId,

                basePort,

                tags,

                techEmails
        );
    }

    public boolean isEmpty() {

        return projectName == null &&
                billingGroupId == null &&
                parentId == null &&
                basePort == null &&
                tags == null &&
                techEmails == null;
    }
}