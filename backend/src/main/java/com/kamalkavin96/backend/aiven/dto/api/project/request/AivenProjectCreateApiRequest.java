package com.kamalkavin96.backend.aiven.dto.api.project.request;

import com.kamalkavin96.backend.aiven.dto.client.project.common.AivenProjectTechnicalEmail;
import com.kamalkavin96.backend.aiven.dto.client.project.request.AivenProjectCreateRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;
import java.util.Map;

public record AivenProjectCreateApiRequest(

        @NotBlank
        @Size(max = 63)
        String projectId,

        @NotBlank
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

    public AivenProjectCreateRequest toClientRequest() {

        return new AivenProjectCreateRequest(

                projectId.trim(),

                billingGroupId.trim(),

                parentId,

                basePort,

                tags == null
                        ? Map.of()
                        : tags,

                techEmails
        );
    }
}