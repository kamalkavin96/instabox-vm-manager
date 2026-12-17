package com.kamalkavin96.backend.mongodb.atlas.organization.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasAccountApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.AtlasOrganizationApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.project.service.AtlasProjectSyncService;

import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasOrganizationSyncResult;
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
public class AtlasOrganizationSyncService {

    private final AtlasAccountRepository accountRepository;

    private final AtlasOrganizationRepository organizationRepository;

    private final AtlasAuthenticationService authenticationService;

    private final AtlasAccountApiClient accountApiClient;

    private final AtlasOrganizationApiClient organizationApiClient;

    private final AtlasOrganizationPersistenceService persistenceService;

    private final AtlasProjectSyncService projectSyncService;

    // ==================================================
    // SYNCHRONIZE ALL ACCOUNT ORGANIZATIONS
    // ==================================================

    public AtlasOrganizationSyncResult syncAccountOrganizations(
            UUID accountId) {

        AtlasAccountEntity account = requireAccount(accountId);

        AtlasCredentials credentials = resolveCredentials(account);

        return syncAccountOrganizations(

                account,

                credentials);
    }

    // ==================================================
    // SYNCHRONIZE USING EXISTING CREDENTIALS
    // ==================================================

    public AtlasOrganizationSyncResult syncAccountOrganizations(

            AtlasAccountEntity account,

            AtlasCredentials credentials) {

        validateCredentialScope(

                account,

                credentials);

        List<AtlasOrganizationResponse> remoteOrganizations = accountApiClient.getOrganizations(
                credentials);

        return syncAccountOrganizations(

                account,

                credentials,

                remoteOrganizations);
    }

    // ==================================================
    // SYNCHRONIZE PREVIOUSLY DISCOVERED ORGANIZATIONS
    // ==================================================

    public AtlasOrganizationSyncResult syncAccountOrganizations(

            AtlasAccountEntity account,

            AtlasCredentials credentials,

            List<AtlasOrganizationResponse> remoteOrganizations) {

        validateCredentialScope(

                account,

                credentials);

        validateOrganizationInventory(
                remoteOrganizations);

        AtlasOrganizationSyncResult result = AtlasOrganizationSyncResult.empty();

        Set<String> discoveredOrganizationIds = new HashSet<>();

        // Synchronize Discovered Organizations

        for (AtlasOrganizationResponse response : remoteOrganizations) {

            discoveredOrganizationIds.add(
                    response.id());

            AtlasOrganizationSyncResult organizationResult = syncRemoteOrganization(

                    account,

                    credentials,

                    response);

            result = result.merge(
                    organizationResult);
        }

        // Verify Missing Local Organizations

        List<AtlasOrganizationEntity> localOrganizations = persistenceService.findByAccountId(
                account.getId());

        for (AtlasOrganizationEntity organization : localOrganizations) {

            if (discoveredOrganizationIds.contains(
                    organization.getOrganizationId())) {

                continue;
            }

            AtlasOrganizationSyncResult organizationResult = syncExistingOrganization(

                    account,

                    credentials,

                    organization);

            result = result.merge(
                    organizationResult);
        }

        log.info(

                "Atlas account organization sync completed: accountId={}, organizations={}, projects={}, clusters={}, status={}",

                account.getId(),

                result.organizations().total(),

                result.projects().total(),

                result.clusters().total(),

                result.status());

        return result;
    }

    // ==================================================
    // SYNCHRONIZE INDIVIDUAL ORGANIZATION
    // ==================================================

    public AtlasOrganizationSyncResult syncOrganization(
            UUID localOrganizationId) {

        AtlasOrganizationEntity organization = requireOrganization(
                localOrganizationId);

        AtlasAccountEntity account = requireAccount(
                organization.getAccountId());

        AtlasCredentials credentials = resolveCredentials(account);

        return syncExistingOrganization(

                account,

                credentials,

                organization);
    }

    // ==================================================
    // SYNCHRONIZE EXISTING LOCAL ORGANIZATION
    // ==================================================

    private AtlasOrganizationSyncResult syncExistingOrganization(

            AtlasAccountEntity account,

            AtlasCredentials credentials,

            AtlasOrganizationEntity organization) {

        AtlasOrganizationResponse response;

        try {

            validateCredentialScope(

                    account,

                    credentials);

            validateOrganizationScope(

                    account,

                    organization);

            response = organizationApiClient.getOrganization(

                    credentials,

                    organization.getOrganizationId());

            if (response == null

                    || !Objects.equals(

                            organization.getOrganizationId(),

                            response.id())) {

                throw new AtlasConflictException(
                        "Atlas returned an unexpected organization");
            }

        } catch (AtlasApiException exception) {

            if (exception.getUpstreamStatus() == 404) {

                return markUnavailableSafely(

                        account,

                        organization);
            }

            return handleOrganizationFailure(

                    account,

                    organization,

                    exception);

        } catch (RuntimeException exception) {

            return handleOrganizationFailure(

                    account,

                    organization,

                    exception);
        }

        return syncRemoteOrganization(

                account,

                credentials,

                response);
    }

    // ==================================================
    // SYNCHRONIZE ORGANIZATION AND CHILD RESOURCES
    // ==================================================

    private AtlasOrganizationSyncResult syncRemoteOrganization(

            AtlasAccountEntity account,

            AtlasCredentials credentials,

            AtlasOrganizationResponse response) {

        AtlasOrganizationPersistenceService.UpsertResult upsertResult;

        // Persist Organization

        try {

            upsertResult = persistenceService.upsert(

                    account.getId(),

                    response);

        } catch (RuntimeException exception) {

            log.warn(

                    "Atlas organization persistence failed: accountId={}, errorType={}",

                    account.getId(),

                    exception.getClass().getSimpleName());

            if (response != null) {

                recordExistingOrganizationFailure(

                        account.getId(),

                        response.id(),

                        safeErrorMessage(exception));
            }

            return AtlasOrganizationSyncResult.failedResult();
        }

        AtlasOrganizationEntity organization = upsertResult.organization();

        AtlasResourceSyncResult organizationResult = upsertResult.result();

        AtlasProjectSyncResult projectResult;

        String syncError = null;

        // Synchronize Projects and Clusters

        try {

            projectResult = projectSyncService.syncOrganizationProjects(

                    organization,

                    credentials);

            if (projectResult.totalFailed() > 0) {

                syncError = "One or more Atlas project or cluster synchronization operations failed";
            }

        } catch (RuntimeException exception) {

            log.warn(

                    "Atlas organization project discovery failed: organizationId={}, errorType={}",

                    organization.getId(),

                    exception.getClass().getSimpleName());

            projectResult = AtlasProjectSyncResult.failedResult();

            syncError = safeErrorMessage(exception);
        }

        // Aggregate Hierarchical Results

        AtlasOrganizationSyncResult result = new AtlasOrganizationSyncResult(

                organizationResult,

                projectResult.projects(),

                projectResult.clusters());

        // Complete Organization Synchronization

        try {

            persistenceService.completeSync(

                    account.getId(),

                    organization.getId(),

                    result.status(),

                    syncError);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to finalize Atlas organization synchronization: organizationId={}",

                    organization.getId());

            recordFailureSafely(

                    account.getId(),

                    organization.getId(),

                    safeErrorMessage(exception));

            return new AtlasOrganizationSyncResult(

                    organizationResult.merge(
                            AtlasResourceSyncResult.failedResult()),

                    projectResult.projects(),

                    projectResult.clusters());
        }

        return result;
    }

    // ==================================================
    // MARK ORGANIZATION UNAVAILABLE
    // ==================================================

    private AtlasOrganizationSyncResult markUnavailableSafely(

            AtlasAccountEntity account,

            AtlasOrganizationEntity organization) {

        try {

            AtlasResourceSyncResult result = persistenceService.markUnavailable(

                    account.getId(),

                    organization.getId());

            return new AtlasOrganizationSyncResult(

                    result,

                    AtlasResourceSyncResult.empty(),

                    AtlasResourceSyncResult.empty());

        } catch (RuntimeException exception) {

            return handleOrganizationFailure(

                    account,

                    organization,

                    exception);
        }
    }

    // ==================================================
    // HANDLE ORGANIZATION FAILURE
    // ==================================================

    private AtlasOrganizationSyncResult handleOrganizationFailure(

            AtlasAccountEntity account,

            AtlasOrganizationEntity organization,

            RuntimeException exception) {

        log.warn(

                "Atlas organization synchronization failed: organizationId={}, errorType={}",

                organization.getId(),

                exception.getClass().getSimpleName());

        recordFailureSafely(

                account.getId(),

                organization.getId(),

                safeErrorMessage(exception));

        return AtlasOrganizationSyncResult.failedResult();
    }

    // ==================================================
    // RECORD EXISTING ORGANIZATION FAILURE
    // ==================================================

    private void recordExistingOrganizationFailure(

            UUID accountId,

            String externalOrganizationId,

            String message) {

        if (externalOrganizationId == null) {

            return;
        }

        try {

            organizationRepository

                    .findByAccountIdAndOrganizationId(

                            accountId,

                            externalOrganizationId)

                    .ifPresent(

                            organization -> recordFailureSafely(

                                    accountId,

                                    organization.getId(),

                                    message));

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to locate Atlas organization for failure recording: accountId={}",

                    accountId);
        }
    }

    // ==================================================
    // RECORD FAILURE SAFELY
    // ==================================================

    private void recordFailureSafely(

            UUID accountId,

            UUID organizationId,

            String message) {

        try {

            persistenceService.markFailed(

                    accountId,

                    organizationId,

                    message);

        } catch (RuntimeException exception) {

            log.warn(

                    "Unable to persist Atlas organization sync failure: organizationId={}",

                    organizationId);
        }
    }

    // ==================================================
    // RESOLVE ACCOUNT CREDENTIALS
    // ==================================================

    private AtlasCredentials resolveCredentials(
            AtlasAccountEntity account) {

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

            AtlasAccountEntity account,

            AtlasCredentials credentials) {

        if (account == null

                || account.getId() == null

                || credentials == null

                || !Objects.equals(

                        account.getId(),

                        credentials.getAccountId())) {

            throw new AtlasConflictException(
                    "Atlas credentials do not belong to the expected account");
        }

        if (!account.isEnabled()) {

            throw new AtlasConflictException(
                    "Atlas account is disabled");
        }
    }

    // ==================================================
    // VALIDATE ORGANIZATION SCOPE
    // ==================================================

    private void validateOrganizationScope(

            AtlasAccountEntity account,

            AtlasOrganizationEntity organization) {

        if (!Objects.equals(

                account.getId(),

                organization.getAccountId())) {

            throw new AtlasConflictException(
                    "Atlas organization parent references are inconsistent");
        }
    }

    // ==================================================
    // VALIDATE COMPLETE ORGANIZATION INVENTORY
    // ==================================================

    private void validateOrganizationInventory(
            List<AtlasOrganizationResponse> organizations) {

        if (organizations == null) {

            throw new AtlasApiException(

                    502,

                    "Atlas returned an invalid organization inventory");
        }

        Set<String> organizationIds = new HashSet<>();

        for (AtlasOrganizationResponse organization : organizations) {

            if (organization == null

                    || organization.id() == null

                    || organization.id().isBlank()

                    || organization.name() == null

                    || organization.name().isBlank()) {

                throw new AtlasApiException(

                        502,

                        "Atlas returned invalid organization information");
            }

            if (!organizationIds.add(
                    organization.id())) {

                throw new AtlasApiException(

                        502,

                        "Duplicate Atlas organization detected");
            }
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

        return "Unable to synchronize Atlas organization";
    }

    // ==================================================
    // LOAD ACCOUNT
    // ==================================================

    private AtlasAccountEntity requireAccount(
            UUID accountId) {

        return accountRepository.findById(accountId)

                .orElseThrow(

                        () -> new AtlasResourceNotFoundException(

                                "Atlas account",

                                accountId));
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
}