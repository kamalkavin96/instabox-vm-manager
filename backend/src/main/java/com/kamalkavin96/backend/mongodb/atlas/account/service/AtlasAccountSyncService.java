package com.kamalkavin96.backend.mongodb.atlas.account.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasAccountApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasOrganizationResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasAuthenticationException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.kamalkavin96.backend.mongodb.atlas.organization.service.AtlasOrganizationSyncService;

import com.kamalkavin96.backend.mongodb.atlas.sync.AtlasSyncCoordinator;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasOrganizationSyncResult;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasAccountSyncService {

    private final AtlasAccountPersistenceService persistenceService;

    private final AtlasAuthenticationService authenticationService;

    private final AtlasAccountApiClient accountApiClient;

    private final AtlasOrganizationSyncService organizationSyncService;

    private final AtlasSyncCoordinator syncCoordinator;

    // ==================================================
    // SYNCHRONIZE INDIVIDUAL ACCOUNT
    // ==================================================

    public AtlasAccountSyncResult syncAccount(UUID accountId) {

        return syncCoordinator.execute(

                accountId,

                () -> executeSync(accountId, null));
    }

    // ==================================================
    // SYNCHRONIZE PREVIOUSLY VALIDATED ACCOUNT
    // ==================================================

    /*
     * Intended for the internal account creation workflow.
     *
     * The organization inventory must have been retrieved
     * using the same credentials stored in this account.
     */

    public AtlasAccountSyncResult syncValidatedAccount(

            UUID accountId,

            List<AtlasOrganizationResponse> organizations) {

        if (organizations == null) {

            throw new AtlasValidationException(
                    "Validated organization inventory is required");
        }

        List<AtlasOrganizationResponse> inventory = List.copyOf(organizations);

        return syncCoordinator.execute(

                accountId,

                () -> executeSync(accountId, inventory));
    }

    // ==================================================
    // SYNCHRONIZE ALL ENABLED ACCOUNTS
    // ==================================================

    public List<AtlasAccountSyncResult> syncAllAccounts() {

        List<AtlasAccountEntity> accounts = persistenceService.findEnabledAccounts();

        List<AtlasAccountSyncResult> results = new ArrayList<>();

        for (AtlasAccountEntity account : accounts) {

            Instant startedAt = Instant.now();

            try {

                AtlasAccountSyncResult result = syncAccount(account.getId());

                results.add(result);

            } catch (RuntimeException exception) {

                log.warn(

                        "Atlas account sync could not start: accountId={}, errorType={}",

                        account.getId(),

                        exception.getClass().getSimpleName());

                // Do not modify persisted status here.
                // Another synchronization may already be running.

                results.add(

                        AtlasAccountSyncResult.failed(

                                account.getId(),

                                account.getAccountName(),

                                account.getStatus(),

                                AtlasOrganizationSyncResult.empty(),

                                safeErrorMessage(exception),

                                startedAt));
            }
        }

        return List.copyOf(results);
    }

    // ==================================================
    // EXECUTE ACCOUNT SYNCHRONIZATION
    // ==================================================

    private AtlasAccountSyncResult executeSync(

            UUID accountId,

            List<AtlasOrganizationResponse> validatedOrganizations) {

        Instant startedAt = Instant.now();

        AtlasAccountEntity account = persistenceService.startSync(accountId);

        AtlasOrganizationSyncResult result = AtlasOrganizationSyncResult.empty();

        boolean credentialsValidated = false;

        try {

            // Resolve and decrypt stored credentials.

            AtlasCredentials credentials = authenticationService.resolveCredentials(
                    account);

            // Discover organizations or reuse validated inventory.

            List<AtlasOrganizationResponse> organizations;

            if (validatedOrganizations == null) {

                organizations = accountApiClient.validateAndFetchOrganizations(
                        credentials);

            } else {

                organizations = validatedOrganizations;
            }

            // Credentials are valid for organization discovery.

            credentialsValidated = true;

            persistenceService.markValidated(accountId);

            // Synchronize the complete resource hierarchy.

            result = organizationSyncService.syncAccountOrganizations(

                    account,

                    credentials,

                    organizations);

            // Determine synchronization result.

            AtlasSyncStatus syncStatus = result.status();

            String syncError = resolveSyncError(result);

            // Persist final account status.

            persistenceService.completeSync(

                    accountId,

                    syncStatus,

                    syncError);

            log.info(

                    "Atlas account sync completed: accountId={}, organizations={}, projects={}, clusters={}, status={}",

                    accountId,

                    result.organizations().total(),

                    result.projects().total(),

                    result.clusters().total(),

                    syncStatus);

            return AtlasAccountSyncResult.completed(

                    accountId,

                    account.getAccountName(),

                    AtlasAccountStatus.ACTIVE,

                    result,

                    syncError,

                    startedAt);

        } catch (RuntimeException exception) {

            return handleFailure(

                    account,

                    result,

                    credentialsValidated,

                    exception,

                    startedAt);
        }
    }

    // ==================================================
    // HANDLE ACCOUNT SYNCHRONIZATION FAILURE
    // ==================================================

    private AtlasAccountSyncResult handleFailure(

            AtlasAccountEntity account,

            AtlasOrganizationSyncResult result,

            boolean credentialsValidated,

            RuntimeException exception,

            Instant startedAt) {

        AtlasAccountStatus accountStatus = resolveAccountStatus(

                account,

                credentialsValidated,

                exception);

        String error = safeErrorMessage(exception);

        // Remove cached OAuth token when authentication fails.

        if (accountStatus == AtlasAccountStatus.INVALID_CREDENTIALS) {

            authenticationService.invalidateToken(
                    account.getId());
        }

        // Persist failure without exposing sensitive information.

        try {

            persistenceService.markFailed(

                    account.getId(),

                    accountStatus,

                    error);

        } catch (RuntimeException persistenceException) {

            log.error(

                    "Unable to persist Atlas account sync failure: accountId={}, errorType={}",

                    account.getId(),

                    persistenceException.getClass().getSimpleName());
        }

        log.warn(

                "Atlas account synchronization failed: accountId={}, accountStatus={}, errorType={}",

                account.getId(),

                accountStatus,

                exception.getClass().getSimpleName());

        return AtlasAccountSyncResult.failed(

                account.getId(),

                account.getAccountName(),

                accountStatus,

                result,

                error,

                startedAt);
    }

    // ==================================================
    // RESOLVE ACCOUNT AUTHENTICATION STATUS
    // ==================================================

    private AtlasAccountStatus resolveAccountStatus(

            AtlasAccountEntity account,

            boolean credentialsValidated,

            RuntimeException exception) {

        if (exception instanceof AtlasAuthenticationException) {

            return AtlasAccountStatus.INVALID_CREDENTIALS;
        }

        if (exception instanceof AtlasApiException apiException) {

            int status = apiException.getUpstreamStatus();

            if (status == 401) {

                return AtlasAccountStatus.INVALID_CREDENTIALS;
            }

            if (status == 403 && !credentialsValidated) {

                return AtlasAccountStatus.ACCESS_DENIED;
            }
        }

        if (credentialsValidated) {

            return AtlasAccountStatus.ACTIVE;
        }

        // Temporary API failures do not invalidate
        // previously validated credentials.

        if (account.getStatus() == AtlasAccountStatus.ACTIVE) {

            return AtlasAccountStatus.ACTIVE;
        }

        return AtlasAccountStatus.ERROR;
    }

    // ==================================================
    // RESOLVE HIERARCHICAL SYNCHRONIZATION ERROR
    // ==================================================

    private String resolveSyncError(
            AtlasOrganizationSyncResult result) {

        if (result.totalFailed() == 0) {

            return null;
        }

        return "Atlas synchronization completed with "

                + result.totalFailed()

                + " failed resource operations";
    }

    // ==================================================
    // SAFE ERROR MESSAGE
    // ==================================================

    private String safeErrorMessage(
            RuntimeException exception) {

        if (exception instanceof AtlasAuthenticationException) {

            return "MongoDB Atlas credential validation failed";
        }

        if (exception instanceof AtlasApiException apiException) {

            return switch (apiException.getUpstreamStatus()) {

                case 401 ->
                    "MongoDB Atlas authentication failed";

                case 403 ->
                    "MongoDB Atlas access denied. Verify permissions and API access list";

                case 429 ->
                    "MongoDB Atlas API rate limit exceeded";

                case 503, 504 ->
                    "MongoDB Atlas API is temporarily unavailable";

                default ->
                    "MongoDB Atlas API request failed with status "

                            + apiException.getUpstreamStatus();
            };
        }

        if (exception instanceof AtlasConflictException conflict) {

            if ("ATLAS_SYNC_IN_PROGRESS".equals(
                    conflict.getErrorCode())) {

                return "Account synchronization is already running";
            }

            return "Atlas account operation conflicts with its current state";
        }

        if (exception instanceof AtlasException atlasException) {

            return "Atlas synchronization failed: "

                    + atlasException.getErrorCode();
        }

        return "Unable to synchronize Atlas account";
    }

    // ==================================================
    // CHECK ACCOUNT SYNCHRONIZATION
    // ==================================================

    public boolean isSyncing(UUID accountId) {

        return syncCoordinator.isSyncing(accountId);
    }
}