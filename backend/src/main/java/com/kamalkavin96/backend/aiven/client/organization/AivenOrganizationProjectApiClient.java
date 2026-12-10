package com.kamalkavin96.backend.aiven.client.organization;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;
import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectListResponse;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenOrganizationProjectApiClient {

    private final RestClient restClient;

    public AivenOrganizationProjectApiClient(
            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Fetch projects under an organization.
     */
    public List<AivenProjectDto> getProjects(

            String apiToken,

            String organizationId,

            String billingGroupId) {

        AivenProjectListResponse response = restClient.get()
                .uri(uriBuilder -> {

                    uriBuilder.path(
                            ORGANIZATION_PROJECTS);

                    if (billingGroupId != null &&
                            !billingGroupId.isBlank()) {

                        uriBuilder.queryParam(
                                "billing_group_id",
                                billingGroupId);
                    }

                    return uriBuilder.build(
                            organizationId);
                })
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenProjectListResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_project_listing_error",
                    "Aiven project listing failed");
        }

        if (response.projects() == null) {
            throw invalidResponse();
        }

        response.projects()
                .forEach(this::validateProject);

        return response.projects();
    }

    /**
     * Fetch projects without a billing group filter.
     */
    public List<AivenProjectDto> getProjects(

            String apiToken,

            String organizationId) {

        return getProjects(
                apiToken,
                organizationId,
                null);
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(
                    400,
                    "missing_api_token",
                    "Aiven API token is required");
        }

        return AUTH_PREFIX + apiToken;
    }

    private void validateProject(AivenProjectDto project) {

        if (project == null ||
                project.projectId() == null ||
                project.projectId().isBlank()) {

            throw invalidResponse();
        }
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid project response from Aiven");
    }
}