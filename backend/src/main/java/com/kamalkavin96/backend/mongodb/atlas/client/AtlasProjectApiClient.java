package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasProjectResponse;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;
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
public class AtlasProjectApiClient {

    private static final String PROJECT_PATH = "/groups/{groupId}";

    private static final String PROJECT_MEDIA_TYPE = "application/vnd.atlas.2023-01-01+json";

    private static final Pattern ATLAS_ID_PATTERN = Pattern.compile("^[a-f0-9]{24}$");

    private final AtlasApiClient apiClient;

    private final AtlasClusterApiClient clusterApiClient;

    // ==================================================
    // GET PROJECT DETAILS
    // ==================================================

    public AtlasProjectResponse getProject(

            AtlasCredentials credentials,

            String projectId) {

        requireCredentials(credentials);

        validateProjectId(projectId);

        AtlasProjectResponse project = apiClient.get(

                credentials,

                PROJECT_PATH,

                Map.of(
                        "groupId",
                        projectId),

                Map.of(),

                PROJECT_MEDIA_TYPE,

                AtlasProjectResponse.class);

        validateProjectResponse(

                project,

                projectId);

        log.debug(

                "Atlas project retrieved: accountId={}, projectId={}",

                credentials.getAccountId(),

                projectId);

        return project;
    }

    // ==================================================
    // GET PROJECT CLUSTERS
    // ==================================================

    public List<AtlasClusterResponse> getClusters(

            AtlasCredentials credentials,

            String projectId) {

        return clusterApiClient.getClusters(

                credentials,

                projectId);
    }

    // ==================================================
    // VALIDATE PROJECT RESPONSE
    // ==================================================

    private void validateProjectResponse(

            AtlasProjectResponse project,

            String expectedProjectId) {

        if (project == null

                || !isValidAtlasId(project.id())

                || project.name() == null

                || project.name().isBlank()

                || !isValidAtlasId(project.orgId())) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned invalid project information");
        }

        if (!expectedProjectId.equals(
                project.id())) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an unexpected project");
        }

        if (project.clusterCount() != null

                && project.clusterCount() < 0) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid project cluster count");
        }
    }

    // ==================================================
    // VALIDATE PROJECT ID
    // ==================================================

    private void validateProjectId(
            String projectId) {

        if (!isValidAtlasId(projectId)) {

            throw new AtlasValidationException(
                    "Invalid Atlas project ID");
        }
    }

    // ==================================================
    // VALIDATE ATLAS ID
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

    public List<AtlasDeploymentResponse> getDeployments(

            AtlasCredentials credentials,

            String projectId) {

        return clusterApiClient.getDeployments(

                credentials,

                projectId);
    }
}