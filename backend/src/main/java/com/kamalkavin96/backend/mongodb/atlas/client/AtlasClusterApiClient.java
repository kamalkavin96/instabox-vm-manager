package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasFlexClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Slf4j
@Component
@RequiredArgsConstructor
public class AtlasClusterApiClient {

    private static final String STANDARD_CLUSTERS_PATH = "/groups/{groupId}/clusters";

    private static final String STANDARD_CLUSTER_PATH = "/groups/{groupId}/clusters/{clusterName}";

    private static final String FLEX_CLUSTERS_PATH = "/groups/{groupId}/flexClusters";

    private static final String FLEX_CLUSTER_PATH = "/groups/{groupId}/flexClusters/{clusterName}";

    private static final String ADVANCED_CONFIGURATION_PATH = "/groups/{groupId}/clusters/{clusterName}/processArgs";

    private static final String STANDARD_MEDIA_TYPE = "application/vnd.atlas.2025-03-12+json";

    private static final String FLEX_LIST_MEDIA_TYPE = "application/vnd.atlas.2025-03-12+json";

    private static final String FLEX_DETAIL_MEDIA_TYPE = "application/vnd.atlas.2024-11-13+json";

    private static final String ADVANCED_CONFIGURATION_MEDIA_TYPE = "application/vnd.atlas.2024-08-05+json";

    private static final Pattern ATLAS_ID_PATTERN = Pattern.compile("^[a-f0-9]{24}$");

    private static final Pattern CLUSTER_NAME_PATTERN = Pattern.compile("^[a-zA-Z0-9][a-zA-Z0-9-]*$");

    private static final ParameterizedTypeReference<AtlasPaginatedResponse<AtlasClusterResponse>> STANDARD_RESPONSE_TYPE =

            new ParameterizedTypeReference<>() {
            };

    private static final ParameterizedTypeReference<AtlasPaginatedResponse<AtlasFlexClusterResponse>> FLEX_RESPONSE_TYPE =

            new ParameterizedTypeReference<>() {
            };

    private static final ParameterizedTypeReference<Map<String, Object>> CONFIGURATION_RESPONSE_TYPE =

            new ParameterizedTypeReference<>() {
            };

    private final AtlasApiClient apiClient;

    private final AtlasPaginationClient paginationClient;

    // ==================================================
    // GET ALL STANDARD CLUSTERS
    // ==================================================

    public List<AtlasClusterResponse> getClusters(

            AtlasCredentials credentials,

            String projectId) {

        validateRequest(credentials, projectId);

        List<AtlasClusterResponse> clusters = paginationClient.fetchAll(

                credentials,

                STANDARD_CLUSTERS_PATH,

                Map.of("groupId", projectId),

                Map.of(
                        "includeDeletedWithRetainedBackups",
                        false),

                STANDARD_MEDIA_TYPE,

                STANDARD_RESPONSE_TYPE,

                AtlasClusterResponse::name);

        clusters.forEach(

                cluster -> validateStandardResponse(

                        cluster,

                        projectId,

                        null));

        return clusters;
    }

    // ==================================================
    // GET STANDARD CLUSTER DETAILS
    // ==================================================

    public AtlasClusterResponse getCluster(

            AtlasCredentials credentials,

            String projectId,

            String clusterName) {

        validateRequest(credentials, projectId);

        validateClusterName(clusterName);

        AtlasClusterResponse cluster = apiClient.get(

                credentials,

                STANDARD_CLUSTER_PATH,

                Map.of(
                        "groupId", projectId,
                        "clusterName", clusterName),

                Map.of(),

                STANDARD_MEDIA_TYPE,

                AtlasClusterResponse.class);

        validateStandardResponse(

                cluster,

                projectId,

                clusterName);

        return cluster;
    }

    // ==================================================
    // GET ALL FLEX CLUSTERS
    // ==================================================

    public List<AtlasFlexClusterResponse> getFlexClusters(

            AtlasCredentials credentials,

            String projectId) {

        validateRequest(credentials, projectId);

        List<AtlasFlexClusterResponse> clusters = paginationClient.fetchAll(

                credentials,

                FLEX_CLUSTERS_PATH,

                Map.of("groupId", projectId),

                Map.of(),

                FLEX_LIST_MEDIA_TYPE,

                FLEX_RESPONSE_TYPE,

                AtlasFlexClusterResponse::name);

        clusters.forEach(

                cluster -> validateFlexResponse(

                        cluster,

                        projectId,

                        null));

        return clusters;
    }

    // ==================================================
    // GET FLEX CLUSTER DETAILS
    // ==================================================

    public AtlasFlexClusterResponse getFlexCluster(

            AtlasCredentials credentials,

            String projectId,

            String clusterName) {

        validateRequest(credentials, projectId);

        validateClusterName(clusterName);

        AtlasFlexClusterResponse cluster = apiClient.get(

                credentials,

                FLEX_CLUSTER_PATH,

                Map.of(
                        "groupId", projectId,
                        "clusterName", clusterName),

                Map.of(),

                FLEX_DETAIL_MEDIA_TYPE,

                AtlasFlexClusterResponse.class);

        validateFlexResponse(

                cluster,

                projectId,

                clusterName);

        return cluster;
    }

    // ==================================================
    // GET ALL DEPLOYMENTS
    // ==================================================

    public List<AtlasDeploymentResponse> getDeployments(

            AtlasCredentials credentials,

            String projectId) {

        validateRequest(credentials, projectId);

        List<AtlasClusterResponse> standardClusters = getClusters(credentials, projectId);

        List<AtlasFlexClusterResponse> flexClusters = getFlexClusters(credentials, projectId);

        List<AtlasDeploymentResponse> deployments = new ArrayList<>();

        Set<String> clusterNames = new HashSet<>();

        for (AtlasClusterResponse cluster : standardClusters) {

            addDeployment(

                    deployments,

                    clusterNames,

                    AtlasDeploymentResponse.fromStandard(cluster));
        }

        for (AtlasFlexClusterResponse cluster : flexClusters) {

            addDeployment(

                    deployments,

                    clusterNames,

                    AtlasDeploymentResponse.fromFlex(cluster));
        }

        log.debug(

                "Atlas deployments retrieved: accountId={}, projectId={}, standard={}, flex={}",

                credentials.getAccountId(),

                projectId,

                standardClusters.size(),

                flexClusters.size());

        return List.copyOf(deployments);
    }

    // ==================================================
    // GET INDIVIDUAL DEPLOYMENT
    // ==================================================

    public AtlasDeploymentResponse getDeployment(

            AtlasCredentials credentials,

            String projectId,

            String clusterName,

            AtlasDeploymentType deploymentType) {

        validateRequest(credentials, projectId);

        validateClusterName(clusterName);

        if (deploymentType == null) {

            throw new AtlasValidationException(
                    "Atlas deployment type is required");
        }

        return switch (deploymentType) {

            case FLEX ->

                AtlasDeploymentResponse.fromFlex(

                        getFlexCluster(

                                credentials,

                                projectId,

                                clusterName));

            case FREE, DEDICATED, UNKNOWN ->

                AtlasDeploymentResponse.fromStandard(

                        getCluster(

                                credentials,

                                projectId,

                                clusterName));
        };
    }

    // ==================================================
    // GET ADVANCED CONFIGURATION
    // ==================================================

    public Map<String, Object> getAdvancedConfiguration(

            AtlasCredentials credentials,

            String projectId,

            String clusterName,

            AtlasDeploymentType deploymentType) {

        validateRequest(credentials, projectId);

        validateClusterName(clusterName);

        if (deploymentType != AtlasDeploymentType.DEDICATED) {

            throw new AtlasValidationException(
                    "Advanced configuration is supported only for eligible dedicated clusters");
        }

        Map<String, Object> configuration = apiClient.execute(

                credentials,

                HttpMethod.GET,

                ADVANCED_CONFIGURATION_PATH,

                Map.of(
                        "groupId", projectId,
                        "clusterName", clusterName),

                Map.of(),

                ADVANCED_CONFIGURATION_MEDIA_TYPE,

                null,

                CONFIGURATION_RESPONSE_TYPE);

        if (configuration == null) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid advanced configuration");
        }

        return configuration;
    }

    // ==================================================
    // ADD DEPLOYMENT
    // ==================================================

    private void addDeployment(

            List<AtlasDeploymentResponse> deployments,

            Set<String> clusterNames,

            AtlasDeploymentResponse deployment) {

        if (!clusterNames.add(deployment.name())) {

            throw new AtlasApiException(

                    502,

                    "Duplicate deployment detected across Atlas cluster endpoints");
        }

        deployments.add(deployment);
    }

    // ==================================================
    // VALIDATE STANDARD RESPONSE
    // ==================================================

    private void validateStandardResponse(

            AtlasClusterResponse cluster,

            String expectedProjectId,

            String expectedClusterName) {

        if (cluster == null) {

            throw invalidClusterResponse();
        }

        validateResponseIdentity(

                cluster.id(),

                cluster.groupId(),

                cluster.name(),

                expectedProjectId,

                expectedClusterName);

        validateDiskSize(cluster.diskSizeGb());
    }

    // ==================================================
    // VALIDATE FLEX RESPONSE
    // ==================================================

    private void validateFlexResponse(

            AtlasFlexClusterResponse cluster,

            String expectedProjectId,

            String expectedClusterName) {

        if (cluster == null) {

            throw invalidClusterResponse();
        }

        validateResponseIdentity(

                cluster.id(),

                cluster.groupId(),

                cluster.name(),

                expectedProjectId,

                expectedClusterName);

        if (cluster.providerSettings() != null) {

            validateDiskSize(

                    cluster.providerSettings()
                            .diskSizeGb());
        }
    }

    // ==================================================
    // VALIDATE RESPONSE IDENTITY
    // ==================================================

    private void validateResponseIdentity(

            String clusterId,

            String groupId,

            String clusterName,

            String expectedProjectId,

            String expectedClusterName) {

        if (!isValidClusterName(clusterName)) {

            throw invalidClusterResponse();
        }

        if (clusterId != null

                && !ATLAS_ID_PATTERN
                        .matcher(clusterId)
                        .matches()) {

            throw invalidClusterResponse();
        }

        if (!expectedProjectId.equals(groupId)) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned a cluster belonging to an unexpected project");
        }

        if (expectedClusterName != null

                && !expectedClusterName.equals(clusterName)) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an unexpected cluster");
        }
    }

    // ==================================================
    // VALIDATE DISK SIZE
    // ==================================================

    private void validateDiskSize(Double diskSize) {

        if (diskSize != null

                && (!Double.isFinite(diskSize)
                        || diskSize < 0)) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid cluster disk size");
        }
    }

    // ==================================================
    // VALIDATE REQUEST
    // ==================================================

    private void validateRequest(

            AtlasCredentials credentials,

            String projectId) {

        if (credentials == null) {

            throw new AtlasValidationException(
                    "Atlas credentials are required");
        }

        if (projectId == null

                || !ATLAS_ID_PATTERN
                        .matcher(projectId)
                        .matches()) {

            throw new AtlasValidationException(
                    "Invalid Atlas project ID");
        }
    }

    private void validateClusterName(String clusterName) {

        if (!isValidClusterName(clusterName)) {

            throw new AtlasValidationException(
                    "Invalid Atlas cluster name");
        }
    }

    private boolean isValidClusterName(String clusterName) {

        return clusterName != null

                && CLUSTER_NAME_PATTERN
                        .matcher(clusterName)
                        .matches();
    }

    private AtlasApiException invalidClusterResponse() {

        return new AtlasApiException(

                502,

                "Atlas returned invalid cluster information");
    }
}