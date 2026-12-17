package com.kamalkavin96.backend.mongodb.atlas.project.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasOrganizationApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.AtlasProjectApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasProjectResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.service.AtlasClusterSyncService;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasProjectSyncResult;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasProjectSyncService {

    private final AtlasAccountRepository accountRepository;

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasProjectRepository projectRepository;

    private final AtlasAuthenticationService authenticationService;

    private final AtlasOrganizationApiClient organizationApiClient;

    private final AtlasProjectApiClient projectApiClient;

    private final AtlasProjectPersistenceService persistenceService;

    private final AtlasClusterSyncService clusterSyncService;

    // ==================================================
    // SYNCHRONIZE ALL ORGANIZATION PROJECTS
    // ==================================================

    public AtlasProjectSyncResult syncOrganizationProjects(
            UUID localOrganizationId) {

        AtlasOrganizationEntity organization = requireOrganization(
                localOrganizationId);

        AtlasCredentials credentials = resolveCredentials(organization);

        return syncOrganizationProjects(

                organization,

                credentials);
    }

    // ==================================================
    // SYNCHRONIZE USING EXISTING CREDENTIALS
    // ==================================================

    public AtlasProjectSyncResult syncOrganizationProjects(

            AtlasOrganizationEntity organization,

            AtlasCredentials credentials) {

        validateCredentialScope(

                organization,

                credentials);

        List<AtlasProjectResponse> remoteProjects = organizationApiClient.getProjects(

                credentials,

                organization.getOrganizationId());

        AtlasProjectSyncResult result = AtlasProjectSyncResult.empty();

        Set<String> discoveredProjectIds = new HashSet<>();

        // Synchronize Discovered Projects

        for (AtlasProjectResponse response : remoteProjects) {

            discoveredProjectIds.add(
                    response.id());

            AtlasProjectSyncResult projectResult = syncRemoteProject(

                    organization,

                    credentials,

                    response);

            result = result.merge(projectResult);
        }

        // Verify Missing Local Projects

        List<AtlasProjectEntity> localProjects = persistenceService.findByOrganizationId(
                organization.getId());

        for (AtlasProjectEntity localProject : localProjects) {

            if (discoveredProjectIds.contains(
                    localProject.getProjectId())) {

                continue;
            }

            AtlasProjectSyncResult projectResult = syncExistingProject(

                    organization,

                    credentials,

                    localProject);

            result = result.merge(projectResult);
        }

        log.info(

                "Atlas organization project sync completed: organizationId={}, projects={}, clusters={}, status={}",

                organization.getId(),

                result.projects().total(),

                result.clusters().total(),

                result.status());

        return result;
    }

    // ==================================================
    // SYNCHRONIZE INDIVIDUAL PROJECT
    // ==================================================

    public AtlasProjectSyncResult syncProject(
            UUID localProjectId) {

        AtlasProjectEntity project = requireProject(localProjectId);

        AtlasOrganizationEntity organization = requireOrganization(
                project.getOrganizationId());

        AtlasCredentials credentials = resolveCredentials(organization);

        return syncExistingProject(

                organization,

                credentials,

                project);
    }

    // ==================================================
    // SYNCHRONIZE EXISTING LOCAL PROJECT
    // ==================================================

    private AtlasProjectSyncResult syncExistingProject(

            AtlasOrganizationEntity organization,

            AtlasCredentials credentials,

            AtlasProjectEntity project) {

        AtlasProjectResponse response;

        try {

            validateProjectScope(

                    organization,

                    project);

            response = projectApiClient.getProject(

                    credentials,

                    project.getProjectId());

        } catch (AtlasApiException exception) {

            if (exception.getUpstreamStatus() == 404) {

                return markUnavailableSafely(

                        organization,

                        project);
            }

            return handleProjectFailure(

                    organization,

                    project,

                    exception);

        } catch (RuntimeException exception) {

            return handleProjectFailure(

                    organization,

                    project,

                    exception);
        }

        return syncRemoteProject(

                organization,

                credentials,

                response);
    }

    // ==================================================
    // SYNCHRONIZE REMOTE PROJECT AND CHILD CLUSTERS
    // ==================================================

    private AtlasProjectSyncResult syncRemoteProject(

            AtlasOrganizationEntity organization,

            AtlasCredentials credentials,

            AtlasProjectResponse response) {

        AtlasProjectPersistenceService.UpsertResult upsertResult;

        // Persist Project

        try {

            upsertResult = persistenceService.upsert(

                    organization.getId(),

                    response);

        } catch (RuntimeException exception) {

            log.warn(

                    "Atlas project persistence failed: organizationId={}, errorType={}",

                    organization.getId(),

                    exception.getClass().getSimpleName());

            if (response != null) {

                recordExistingProjectFailure(

                        organization,

                        response.id(),

                        safeErrorMessage(exception));
            }

            return AtlasProjectSyncResult.failedResult();
        }

        AtlasProjectEntity project = upsertResult.project();

        AtlasResourceSyncResult projectResult = upsertResult.result();

        AtlasResourceSyncResult clusterResult;

        String syncError = null;

        // Synchronize Child Clusters

        try {

            clusterResult = clusterSyncService.syncProjectClusters(

                    project,

                    credentials);

            if (clusterResult.failed() > 0) {

                syncError = "One or more Atlas cluster synchronization operations failed";
            }

        } catch (RuntimeException exception) {

            log.warn(

                    "Atlas project cluster discovery failed: projectId={}, errorType={}",

                    project.getId(),

                    exception.getClass().getSimpleName());

            clusterResult = AtlasResourceSyncResult.failedResult();

            syncError = safeErrorMessage(exception);
        }

        // Aggregate Results

        AtlasProjectSyncResult result = new AtlasProjectSyncResult(

                projectResult,

                clusterResult);

        // Complete Project Synchronization

        try {

            persistenceService.completeSync(

                    organization.getId(),

                    project.getId(),

                    result.status(),

                    syncError);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to finalize Atlas project synchronization: projectId={}",

                    project.getId());

            recordFailureSafely(

                    organization.getId(),

                    project.getId(),

                    safeErrorMessage(exception));

            // Preserve already committed import counts.
            // Record the failed finalization separately.

            return new AtlasProjectSyncResult(

                    projectResult.merge(
                            AtlasResourceSyncResult.failedResult()),

                    clusterResult);
        }

        return result;
    }

    // ==================================================
    // MARK PROJECT UNAVAILABLE
    // ==================================================

    private AtlasProjectSyncResult markUnavailableSafely(

            AtlasOrganizationEntity organization,

            AtlasProjectEntity project) {

        try {

            AtlasResourceSyncResult result = persistenceService.markUnavailable(

                    organization.getId(),

                    project.getId());

            return new AtlasProjectSyncResult(

                    result,

                    AtlasResourceSyncResult.empty());

        } catch (RuntimeException exception) {

            return handleProjectFailure(

                    organization,

                    project,

                    exception);
        }
    }

    // ==================================================
    // HANDLE PROJECT FAILURE
    // ==================================================

    private AtlasProjectSyncResult handleProjectFailure(

            AtlasOrganizationEntity organization,

            AtlasProjectEntity project,

            RuntimeException exception) {

        log.warn(

                "Atlas project synchronization failed: projectId={}, errorType={}",

                project.getId(),

                exception.getClass().getSimpleName());

        recordFailureSafely(

                organization.getId(),

                project.getId(),

                safeErrorMessage(exception));

        return AtlasProjectSyncResult.failedResult();
    }

    // ==================================================
    // RECORD EXISTING PROJECT FAILURE
    // ==================================================

    private void recordExistingProjectFailure(

            AtlasOrganizationEntity organization,

            String externalProjectId,

            String message) {

        if (externalProjectId == null) {

            return;
        }

        try {

            projectRepository

                    .findByAccountIdAndProjectId(

                            organization.getAccountId(),

                            externalProjectId)

                    .filter(

                            project -> Objects.equals(

                                    project.getOrganizationId(),

                                    organization.getId()))

                    .ifPresent(

                            project -> recordFailureSafely(

                                    organization.getId(),

                                    project.getId(),

                                    message));

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to locate Atlas project for failure recording: organizationId={}",

                    organization.getId());
        }
    }

    // ==================================================
    // RECORD FAILURE SAFELY
    // ==================================================

    private void recordFailureSafely(

            UUID organizationId,

            UUID projectId,

            String message) {

        try {

            persistenceService.markFailed(

                    organizationId,

                    projectId,

                    message);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to persist Atlas project sync failure: projectId={}",

                    projectId);
        }
    }

    // ==================================================
    // RESOLVE ACCOUNT CREDENTIALS
    // ==================================================

    private AtlasCredentials resolveCredentials(
            AtlasOrganizationEntity organization) {

        AtlasAccountEntity account = accountRepository.findById(

                organization.getAccountId()

        ).orElseThrow(

                () -> new AtlasResourceNotFoundException(

                        "Atlas account",

                        organization.getAccountId()));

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

            AtlasOrganizationEntity organization,

            AtlasCredentials credentials) {

        if (organization == null

                || organization.getId() == null

                || credentials == null

                || !Objects.equals(

                        organization.getAccountId(),

                        credentials.getAccountId())) {

            throw new AtlasConflictException(
                    "Atlas credentials do not belong to the expected account");
        }
    }

    // ==================================================
    // VALIDATE PROJECT SCOPE
    // ==================================================

    private void validateProjectScope(

            AtlasOrganizationEntity organization,

            AtlasProjectEntity project) {

        if (!Objects.equals(

                organization.getId(),

                project.getOrganizationId()

        ) || !Objects.equals(

                organization.getAccountId(),

                project.getAccountId())) {

            throw new AtlasConflictException(
                    "Atlas project parent references are inconsistent");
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

        return "Unable to synchronize Atlas project";
    }

    // ==================================================
    // LOAD ORGANIZATION
    // ==================================================

    private AtlasOrganizationEntity requireOrganization(
            UUID organizationId) {

        return organizationRepository.findById(organizationId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas organization",

                                organizationId));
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