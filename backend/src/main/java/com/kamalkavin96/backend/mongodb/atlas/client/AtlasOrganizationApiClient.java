package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasProjectResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Slf4j
@Component
@RequiredArgsConstructor
public class AtlasOrganizationApiClient {

    private static final String ORGANIZATION_PATH = "/orgs/{orgId}";

    private static final String ORGANIZATION_PROJECTS_PATH = "/orgs/{orgId}/groups";

    private static final String ORGANIZATION_MEDIA_TYPE = "application/vnd.atlas.2023-01-01+json";

    private static final String PROJECTS_MEDIA_TYPE = "application/vnd.atlas.2023-01-01+json";

    private static final Pattern ATLAS_ID_PATTERN = Pattern.compile("^[a-f0-9]{24}$");

    private static final ParameterizedTypeReference<AtlasPaginatedResponse<AtlasProjectResponse>> PROJECTS_RESPONSE_TYPE =

            new ParameterizedTypeReference<>() {
            };

    private final AtlasApiClient apiClient;

    private final AtlasPaginationClient paginationClient;

    // ==================================================
    // GET ORGANIZATION DETAILS
    // ==================================================

    public AtlasOrganizationResponse getOrganization(

            AtlasCredentials credentials,

            String organizationId) {

        requireCredentials(credentials);

        validateOrganizationId(organizationId);

        AtlasOrganizationResponse organization = apiClient.get(

                credentials,

                ORGANIZATION_PATH,

                Map.of(
                        "orgId",
                        organizationId),

                Map.of(),

                ORGANIZATION_MEDIA_TYPE,

                AtlasOrganizationResponse.class);

        validateOrganizationResponse(

                organization,

                organizationId);

        log.debug(

                "Atlas organization retrieved: accountId={}, organizationId={}",

                credentials.getAccountId(),

                organizationId);

        return organization;
    }

    // ==================================================
    // GET ALL PROJECTS UNDER ORGANIZATION
    // ==================================================

    public List<AtlasProjectResponse> getProjects(

            AtlasCredentials credentials,

            String organizationId) {

        requireCredentials(credentials);

        validateOrganizationId(organizationId);

        List<AtlasProjectResponse> projects = paginationClient.fetchAll(

                credentials,

                ORGANIZATION_PROJECTS_PATH,

                Map.of(
                        "orgId",
                        organizationId),

                Map.of(),

                PROJECTS_MEDIA_TYPE,

                PROJECTS_RESPONSE_TYPE,

                AtlasProjectResponse::id);

        projects.forEach(

                project -> validateProjectResponse(

                        project,

                        organizationId));

        log.debug(

                "Atlas organization projects retrieved: accountId={}, organizationId={}, count={}",

                credentials.getAccountId(),

                organizationId,

                projects.size());

        return projects;
    }

    // ==================================================
    // VALIDATE ORGANIZATION RESPONSE
    // ==================================================

    private void validateOrganizationResponse(

            AtlasOrganizationResponse organization,

            String expectedOrganizationId) {

        if (organization == null

                || !isValidAtlasId(organization.id())

                || organization.name() == null

                || organization.name().isBlank()) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned invalid organization information");
        }

        if (!expectedOrganizationId.equals(
                organization.id())) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an unexpected organization");
        }
    }

    // ==================================================
    // VALIDATE PROJECT RESPONSE
    // ==================================================

    private void validateProjectResponse(

            AtlasProjectResponse project,

            String expectedOrganizationId) {

        if (project == null

                || !isValidAtlasId(project.id())

                || project.name() == null

                || project.name().isBlank()

                || !isValidAtlasId(project.orgId())) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned invalid project information");
        }

        if (!expectedOrganizationId.equals(
                project.orgId())) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned a project belonging to an unexpected organization");
        }

        if (project.clusterCount() != null

                && project.clusterCount() < 0) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid project cluster count");
        }
    }

    // ==================================================
    // VALIDATE ORGANIZATION ID
    // ==================================================

    private void validateOrganizationId(
            String organizationId) {

        if (!isValidAtlasId(organizationId)) {

            throw new AtlasValidationException(
                    "Invalid Atlas organization ID");
        }
    }

    // ==================================================
    // VALIDATE ATLAS ID FORMAT
    // ==================================================

    private boolean isValidAtlasId(String value) {

        return value != null

                && ATLAS_ID_PATTERN
                        .matcher(value)
                        .matches();
    }

    // ==================================================
    // VALIDATE CREDENTIALS
    // ==================================================

    private void requireCredentials(
            AtlasCredentials credentials) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }
    }
}