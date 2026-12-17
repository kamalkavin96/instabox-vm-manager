package com.kamalkavin96.backend.mongodb.atlas.cluster.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasClusterApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasClusterSyncService {

    private final AtlasAccountRepository accountRepository;

    private final AtlasProjectRepository projectRepository;

    private final AtlasClusterRepository clusterRepository;

    private final AtlasAuthenticationService authenticationService;

    private final AtlasClusterApiClient clusterApiClient;

    private final AtlasClusterPersistenceService persistenceService;

    // ==================================================
    // SYNCHRONIZE ALL PROJECT CLUSTERS
    // ==================================================

    public AtlasResourceSyncResult syncProjectClusters(
            UUID localProjectId) {

        AtlasProjectEntity project = requireProject(localProjectId);

        AtlasCredentials credentials = resolveCredentials(project);

        return syncProjectClusters(

                project,

                credentials);
    }

    // ==================================================
    // SYNCHRONIZE USING EXISTING CREDENTIALS
    // ==================================================

    public AtlasResourceSyncResult syncProjectClusters(

            AtlasProjectEntity project,

            AtlasCredentials credentials) {

        validateCredentialScope(

                project,

                credentials);

        // External API request.
        // No database transaction is opened here.

        List<AtlasDeploymentResponse> deployments = clusterApiClient.getDeployments(

                credentials,

                project.getProjectId());

        AtlasResourceSyncResult result = AtlasResourceSyncResult.empty();

        Set<String> discoveredClusterNames = new HashSet<>();

        // Create or Update Discovered Deployments

        for (AtlasDeploymentResponse deployment : deployments) {

            discoveredClusterNames.add(
                    deployment.name());

            try {

                AtlasResourceSyncResult resourceResult = persistenceService.upsert(

                        project.getId(),

                        deployment);

                result = result.merge(resourceResult);

            } catch (RuntimeException exception) {

                log.warn(

                        "Atlas cluster synchronization failed: projectId={}, clusterName={}, errorType={}",

                        project.getId(),

                        deployment.name(),

                        exception.getClass().getSimpleName());

                recordExistingClusterFailure(

                        project,

                        deployment.name(),

                        safeErrorMessage(exception));

                result = result.merge(

                        AtlasResourceSyncResult.failedResult());
            }
        }

        // Verify Missing Local Deployments

        List<AtlasClusterEntity> localClusters = persistenceService.findByProjectId(
                project.getId());

        for (AtlasClusterEntity localCluster : localClusters) {

            if (discoveredClusterNames.contains(
                    localCluster.getClusterName())) {

                continue;
            }

            AtlasResourceSyncResult resourceResult = syncExistingCluster(

                    project,

                    credentials,

                    localCluster);

            result = result.merge(resourceResult);
        }

        log.info(

                "Atlas project cluster sync completed: projectId={}, created={}, updated={}, unavailable={}, failed={}",

                project.getId(),

                result.created(),

                result.updated(),

                result.unavailable(),

                result.failed());

        return result;
    }

    // ==================================================
    // SYNCHRONIZE INDIVIDUAL CLUSTER
    // ==================================================

    public AtlasResourceSyncResult syncCluster(
            UUID localClusterId) {

        AtlasClusterEntity cluster = clusterRepository.findById(localClusterId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas cluster",

                                localClusterId));

        AtlasProjectEntity project = requireProject(
                cluster.getProjectId());

        AtlasCredentials credentials = resolveCredentials(project);

        return syncExistingCluster(

                project,

                credentials,

                cluster);
    }

    // ==================================================
    // SYNCHRONIZE EXISTING CLUSTER
    // ==================================================

    private AtlasResourceSyncResult syncExistingCluster(

            AtlasProjectEntity project,

            AtlasCredentials credentials,

            AtlasClusterEntity cluster) {

        try {

            validateClusterScope(

                    project,

                    cluster);

            Optional<AtlasDeploymentResponse> deployment = findRemoteDeployment(

                    credentials,

                    project.getProjectId(),

                    cluster.getClusterName(),

                    cluster.getDeploymentType());

            if (deployment.isPresent()) {

                return persistenceService.upsert(

                        project.getId(),

                        deployment.get());
            }

            // Both remote deployment endpoints returned 404.

            return persistenceService.markUnavailable(

                    project.getId(),

                    cluster.getId());

        } catch (RuntimeException exception) {

            log.warn(

                    "Atlas individual cluster sync failed: clusterId={}, errorType={}",

                    cluster.getId(),

                    exception.getClass().getSimpleName());

            recordFailureSafely(

                    project.getId(),

                    cluster.getId(),

                    safeErrorMessage(exception));

            return AtlasResourceSyncResult.failedResult();
        }
    }

    // ==================================================
    // FIND REMOTE DEPLOYMENT
    // ==================================================

    private Optional<AtlasDeploymentResponse> findRemoteDeployment(

            AtlasCredentials credentials,

            String externalProjectId,

            String clusterName,

            AtlasDeploymentType knownDeploymentType) {

        boolean flexFirst = knownDeploymentType == AtlasDeploymentType.FLEX;

        Optional<AtlasDeploymentResponse> firstResult = findUsingEndpoint(

                credentials,

                externalProjectId,

                clusterName,

                flexFirst);

        if (firstResult.isPresent()) {

            return firstResult;
        }

        // A deployment may have changed its tier.
        // Check the other endpoint before marking unavailable.

        return findUsingEndpoint(

                credentials,

                externalProjectId,

                clusterName,

                !flexFirst);
    }

    // ==================================================
    // FIND USING SPECIFIC ENDPOINT
    // ==================================================

    private Optional<AtlasDeploymentResponse> findUsingEndpoint(

            AtlasCredentials credentials,

            String externalProjectId,

            String clusterName,

            boolean flex) {

        try {

            AtlasDeploymentResponse deployment;

            if (flex) {

                deployment = AtlasDeploymentResponse.fromFlex(

                        clusterApiClient.getFlexCluster(

                                credentials,

                                externalProjectId,

                                clusterName));

            } else {

                deployment = AtlasDeploymentResponse.fromStandard(

                        clusterApiClient.getCluster(

                                credentials,

                                externalProjectId,

                                clusterName));
            }

            return Optional.of(deployment);

        } catch (AtlasApiException exception) {

            if (exception.getUpstreamStatus() == 404) {

                return Optional.empty();
            }

            // Authentication, permission, rate limit and
            // network failures must not be treated as missing.

            throw exception;
        }
    }

    // ==================================================
    // RESOLVE ACCOUNT CREDENTIALS
    // ==================================================

    private AtlasCredentials resolveCredentials(
            AtlasProjectEntity project) {

        AtlasAccountEntity account = accountRepository.findById(

                project.getAccountId()

        ).orElseThrow(

                () -> new AtlasResourceNotFoundException(

                        "Atlas account",

                        project.getAccountId()));

        if (!account.isEnabled()) {

            throw new AtlasConflictException(
                    "Atlas account is disabled");
        }

        return authenticationService.resolveCredentials(
                account);
    }

    // ==================================================
    // VALIDATE CREDENTIAL SCOPE
    // ==================================================

    private void validateCredentialScope(

            AtlasProjectEntity project,

            AtlasCredentials credentials) {

        if (project == null

                || project.getId() == null

                || credentials == null

                || !Objects.equals(

                        project.getAccountId(),

                        credentials.getAccountId())) {

            throw new AtlasConflictException(
                    "Atlas credentials do not belong to the expected account");
        }
    }

    // ==================================================
    // VALIDATE CLUSTER SCOPE
    // ==================================================

    private void validateClusterScope(

            AtlasProjectEntity project,

            AtlasClusterEntity cluster) {

        if (!Objects.equals(

                project.getId(),

                cluster.getProjectId()

        ) || !Objects.equals(

                project.getAccountId(),

                cluster.getAccountId()

        ) || !Objects.equals(

                project.getOrganizationId(),

                cluster.getOrganizationId())) {

            throw new AtlasConflictException(
                    "Atlas cluster parent references are inconsistent");
        }
    }

    // ==================================================
    // RECORD EXISTING CLUSTER FAILURE
    // ==================================================

    private void recordExistingClusterFailure(

            AtlasProjectEntity project,

            String clusterName,

            String message) {

        try {

            clusterRepository

                    .findByAccountIdAndProjectIdAndClusterName(

                            project.getAccountId(),

                            project.getId(),

                            clusterName)

                    .ifPresent(

                            cluster -> recordFailureSafely(

                                    project.getId(),

                                    cluster.getId(),

                                    message));

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to locate Atlas cluster for failure recording: projectId={}",

                    project.getId());
        }
    }

    // ==================================================
    // RECORD FAILURE WITHOUT INTERRUPTING OTHER CLUSTERS
    // ==================================================

    private void recordFailureSafely(

            UUID projectId,

            UUID clusterId,

            String message) {

        try {

            persistenceService.markFailed(

                    projectId,

                    clusterId,

                    message);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to persist Atlas cluster sync failure: clusterId={}",

                    clusterId);
        }
    }

    // ==================================================
    // SAFE ERROR MESSAGE
    // ==================================================

    private String safeErrorMessage(
            RuntimeException exception) {

        if (exception instanceof AtlasApiException apiException) {

            return "MongoDB Atlas API request failed with status "

                    + apiException.getUpstreamStatus();
        }

        if (exception instanceof AtlasException atlasException) {

            return "Atlas synchronization failed: "

                    + atlasException.getErrorCode();
        }

        return "Unable to synchronize Atlas cluster";
    }

    // ==================================================
    // LOAD PROJECT
    // ==================================================

    private AtlasProjectEntity requireProject(
            UUID projectId) {

        return projectRepository.findById(projectId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas project",

                                projectId));
    }
}