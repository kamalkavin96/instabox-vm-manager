package com.kamalkavin96.backend.aiven.client.project;

import com.kamalkavin96.backend.aiven.client.organization.AivenOrganizationProjectApiClient;

import com.kamalkavin96.backend.aiven.dto.client.project.request.AivenProjectCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.project.request.AivenProjectUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenProjectApiClient {

    private final RestClient restClient;

    private final AivenOrganizationProjectApiClient organizationProjectApiClient;

    public AivenProjectApiClient(

            @Qualifier("aivenRestClient") RestClient restClient,

            AivenOrganizationProjectApiClient organizationProjectApiClient) {

        this.restClient = restClient;

        this.organizationProjectApiClient = organizationProjectApiClient;
    }

    /**
     * List projects under an organization.
     */
    public List<AivenProjectDto> getProjects(

            String apiToken,

            String organizationId) {

        return organizationProjectApiClient.getProjects(
                apiToken,
                organizationId);
    }

    /**
     * List projects filtered by billing group.
     */
    public List<AivenProjectDto> getProjects(

            String apiToken,

            String organizationId,

            String billingGroupId) {

        return organizationProjectApiClient.getProjects(
                apiToken,
                organizationId,
                billingGroupId);
    }

    /**
     * Retrieve project details.
     */
    public AivenProjectDto getProject(

            String apiToken,

            String organizationId,

            String projectId) {

        AivenProjectDto response = restClient.get()
                .uri(
                        ORGANIZATION_PROJECT_DETAILS,
                        organizationId,
                        projectId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenProjectDto.class);

        return validateProject(response);
    }

    /**
     * Create a project under an organization.
     */
    public AivenProjectDto createProject(

            String apiToken,

            String organizationId,

            AivenProjectCreateRequest request) {

        AivenProjectDto response = restClient.post()
                .uri(
                        ORGANIZATION_PROJECTS,
                        organizationId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenProjectDto.class);

        return validateProject(response);
    }

    /**
     * Update project configuration.
     */
    public AivenProjectDto updateProject(

            String apiToken,

            String organizationId,

            String projectId,

            AivenProjectUpdateRequest request) {

        AivenProjectDto response = restClient.patch()
                .uri(
                        ORGANIZATION_PROJECT_DETAILS,
                        organizationId,
                        projectId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenProjectDto.class);

        return validateProject(response);
    }

    /**
     * Delete a project.
     */
    public void deleteProject(

            String apiToken,

            String organizationId,

            String projectId) {

        restClient.delete()
                .uri(
                        ORGANIZATION_PROJECT_DETAILS,
                        organizationId,
                        projectId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .toBodilessEntity();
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

    private AivenProjectDto validateProject(
            AivenProjectDto project) {

        if (project == null ||
                project.projectId() == null ||
                project.projectId().isBlank()) {

            throw new AivenApiException(
                    502,
                    "invalid_aiven_response",
                    "Invalid project response from Aiven");
        }

        return project;
    }
}