package com.kamalkavin96.backend.mongodb.atlas.account.service;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.*;
import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.mapper.AtlasAccountMapper;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;
import com.kamalkavin96.backend.mongodb.atlas.account.specification.AtlasAccountSpecification;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasAuthenticationService;
import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasAccountApiClient;

import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasAuthenticationException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.sync.AtlasSyncCoordinator;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;

import com.kamalkavin96.backend.mongodb.atlas.common.statistics.AtlasStatisticsService;

import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasAccountService {

        private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(

                        "accountName",
                        "authType",
                        "status",
                        "syncStatus",
                        "createdAt",
                        "updatedAt",
                        "syncedAt",
                        "lastValidatedAt");

        private final AtlasAccountRepository accountRepository;

        private final AtlasOrganizationRepository organizationRepository;

        private final AtlasProjectRepository projectRepository;

        private final AtlasClusterRepository clusterRepository;

        private final AtlasClusterConnectionRepository connectionRepository;

        private final AtlasAccountCreationService creationService;

        private final AtlasAccountPersistenceService persistenceService;

        private final AtlasAccountDeletionService deletionService;

        private final AtlasAccountSyncService accountSyncService;

        private final AtlasAccountMapper accountMapper;

        private final AtlasAuthenticationService authenticationService;

        private final AtlasAccountApiClient accountApiClient;

        private final AtlasSyncCoordinator syncCoordinator;

        private final Validator validator;

        private final AtlasStatisticsService statisticsService;

        // ==================================================
        // CREATE ACCOUNT
        // ==================================================

        public AtlasCreateAccountResponse createAccount(
                        AtlasCreateAccountRequest request) {

                return creationService.createAccount(request);
        }

        // ==================================================
        // LIST ACCOUNTS
        // ==================================================

        public AtlasPageResponse<AtlasAccountResponse> getAccounts(

                        String search,

                        AtlasAuthType authType,

                        AtlasAccountStatus status,

                        AtlasSyncStatus syncStatus,

                        Boolean enabled,

                        int page,

                        int size,

                        String sortBy,

                        String sortDirection) {

                validatePagination(page, size);

                if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {

                        throw new AtlasValidationException(
                                        "Unsupported account sort field");
                }

                Sort.Direction direction;

                try {

                        direction = Sort.Direction.fromString(sortDirection);

                } catch (IllegalArgumentException exception) {

                        throw new AtlasValidationException(
                                        "Sort direction must be asc or desc");
                }

                Sort sort = Sort.by(direction, sortBy)

                                .and(Sort.by(Sort.Direction.ASC, "id"));

                PageRequest pageable = PageRequest.of(page, size, sort);

                Page<AtlasAccountEntity> accounts = accountRepository.findAll(

                                AtlasAccountSpecification.filter(

                                                search,
                                                authType,
                                                status,
                                                syncStatus,
                                                enabled),

                                pageable);

                return AtlasPageResponse.from(

                                accounts,

                                accountMapper::toResponse);
        }

        // ==================================================
        // GET ACCOUNT DETAILS
        // ==================================================

        public AtlasAccountResponse getAccount(UUID accountId) {

                return accountMapper.toResponse(

                                persistenceService.getAccount(accountId));
        }

        // ==================================================
        // UPDATE ACCOUNT CONFIGURATION
        // ==================================================

        public AtlasAccountResponse updateAccount(

                        UUID accountId,

                        AtlasUpdateAccountRequest request) {

                validateRequest(request);

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        AtlasAccountEntity account = persistenceService.updateAccount(

                                                        accountId,

                                                        request);

                                        if (!account.isEnabled()) {

                                                authenticationService.invalidateToken(
                                                                accountId);
                                        }

                                        return accountMapper.toResponse(account);
                                });
        }

        // ==================================================
        // UPDATE ACCOUNT CREDENTIALS
        // ==================================================

        public AtlasAccountResponse updateCredentials(

                        UUID accountId,

                        AtlasUpdateCredentialsRequest request) {

                validateRequest(request);

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        AtlasAccountEntity account = persistenceService.getAccount(
                                                        accountId);

                                        requireEnabled(account);

                                        AtlasCredentials credentials = createReplacementCredentials(

                                                        accountId,

                                                        request);

                                        persistenceService
                                                        .ensureReplacementCredentialsAvailable(

                                                                        accountId,

                                                                        credentials);

                                        // Validate new credentials without caching
                                        // their OAuth token under the existing account.

                                        AtlasCredentials validationCredentials = withoutAccountId(credentials);

                                        accountApiClient.validateCredentials(
                                                        validationCredentials);

                                        // Existing credentials remain unchanged
                                        // if remote validation fails.

                                        AtlasAccountEntity updated = persistenceService
                                                        .replaceValidatedCredentials(

                                                                        accountId,

                                                                        credentials);

                                        authenticationService.invalidateToken(
                                                        accountId);

                                        return accountMapper.toResponse(updated);
                                });
        }

        // ==================================================
        // VALIDATE EXISTING CREDENTIALS
        // ==================================================

        public AtlasAccountValidationResponse validateAccount(
                        UUID accountId) {

                return syncCoordinator.execute(

                                accountId,

                                () -> executeValidation(accountId));
        }

        private AtlasAccountValidationResponse executeValidation(
                        UUID accountId) {

                AtlasAccountEntity account = persistenceService.getAccount(accountId);

                requireEnabled(account);

                AtlasAccountStatus status;

                boolean valid;

                String message;

                try {

                        AtlasCredentials credentials = authenticationService.resolveCredentials(
                                        account);

                        accountApiClient.validateCredentials(
                                        credentials);

                        status = AtlasAccountStatus.ACTIVE;

                        valid = true;

                        message = "Atlas credentials validated successfully";

                } catch (AtlasAuthenticationException exception) {

                        status = AtlasAccountStatus.INVALID_CREDENTIALS;

                        valid = false;

                        message = "Atlas credential validation failed";

                        authenticationService.invalidateToken(
                                        accountId);

                } catch (AtlasApiException exception) {

                        int upstreamStatus = exception.getUpstreamStatus();

                        valid = false;

                        if (upstreamStatus == 401) {

                                status = AtlasAccountStatus.INVALID_CREDENTIALS;

                                message = "Atlas authentication failed";

                                authenticationService.invalidateToken(
                                                accountId);

                        } else if (upstreamStatus == 403) {

                                status = AtlasAccountStatus.ACCESS_DENIED;

                                message = "Atlas access denied. Verify permissions and API access list";

                        } else {

                                status = account.getStatus();

                                message = "Unable to validate Atlas credentials. API status: "

                                                + upstreamStatus;
                        }
                }

                AtlasAccountEntity updated = persistenceService.recordValidation(

                                accountId,

                                status,

                                valid);

                return new AtlasAccountValidationResponse(

                                accountId,

                                valid,

                                status,

                                message,

                                Instant.now(),

                                updated.getLastValidatedAt());
        }

        // ==================================================
        // SYNCHRONIZE INDIVIDUAL ACCOUNT
        // ==================================================

        public AtlasAccountSyncResult syncAccount(
                        UUID accountId) {

                return accountSyncService.syncAccount(accountId);
        }

        // ==================================================
        // SYNCHRONIZE ALL ENABLED ACCOUNTS
        // ==================================================

        public List<AtlasAccountSyncResult> syncAllAccounts() {

                return accountSyncService.syncAllAccounts();
        }

        // ==================================================
        // DELETE LOCAL ACCOUNT
        // ==================================================

        public AtlasDeleteResponse deleteAccount(
                        UUID accountId) {

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        AtlasDeleteResponse response = deletionService.deleteLocalAccount(
                                                        accountId);

                                        authenticationService.invalidateToken(
                                                        accountId);

                                        return response;
                                });
        }

        // ==================================================
        // GLOBAL ACCOUNT SUMMARY
        // ==================================================

        public AtlasAccountSummaryResponse getSummary() {

                return statisticsService.getAccountSummary(null);
        }
        // ==================================================
        // INDIVIDUAL ACCOUNT SUMMARY
        // ==================================================

        public AtlasAccountSummaryResponse getAccountSummary(
                        UUID accountId) {

                accountRepository.findById(accountId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas account",

                                                                accountId));

                return statisticsService.getAccountSummary(
                                accountId);
        }
        // ==================================================
        // CREATE REPLACEMENT CREDENTIALS
        // ==================================================

        private AtlasCredentials createReplacementCredentials(

                        UUID accountId,

                        AtlasUpdateCredentialsRequest request) {

                return switch (request.authType()) {

                        case API_KEY -> {

                                requireValue(
                                                request.publicKey(),
                                                "Public key is required");

                                requireValue(
                                                request.privateKey(),
                                                "Private key is required");

                                if (request.clientId() != null

                                                || request.clientSecret() != null) {

                                        throw new AtlasValidationException(
                                                        "Service account fields are not allowed for API key authentication");
                                }

                                yield AtlasCredentials.apiKey(

                                                accountId,

                                                request.publicKey().trim(),

                                                request.privateKey());
                        }

                        case SERVICE_ACCOUNT -> {

                                requireValue(
                                                request.clientId(),
                                                "Client ID is required");

                                requireValue(
                                                request.clientSecret(),
                                                "Client secret is required");

                                if (request.publicKey() != null

                                                || request.privateKey() != null) {

                                        throw new AtlasValidationException(
                                                        "API key fields are not allowed for service account authentication");
                                }

                                yield AtlasCredentials.serviceAccount(

                                                accountId,

                                                request.clientId().trim(),

                                                request.clientSecret());
                        }
                };
        }

        // ==================================================
        // CREATE UNCACHED VALIDATION CREDENTIALS
        // ==================================================

        private AtlasCredentials withoutAccountId(
                        AtlasCredentials credentials) {

                return switch (credentials.getAuthType()) {

                        case API_KEY -> AtlasCredentials.apiKey(

                                        null,

                                        credentials.getPublicKey(),

                                        credentials.getPrivateKey());

                        case SERVICE_ACCOUNT ->
                                AtlasCredentials.serviceAccount(

                                                null,

                                                credentials.getClientId(),

                                                credentials.getClientSecret());
                };
        }

        // ==================================================
        // VALIDATE REQUEST
        // ==================================================

        private void validateRequest(Object request) {

                if (request == null

                                || !validator.validate(request).isEmpty()) {

                        throw new AtlasValidationException(
                                        "Invalid Atlas account request");
                }
        }

        private void validatePagination(int page, int size) {

                if (page < 0) {

                        throw new AtlasValidationException(
                                        "Page must be greater than or equal to zero");
                }

                if (size < 1 || size > 100) {

                        throw new AtlasValidationException(
                                        "Page size must be between 1 and 100");
                }
        }

        private void requireEnabled(
                        AtlasAccountEntity account) {

                if (!account.isEnabled()) {

                        throw new AtlasConflictException(
                                        "Atlas account is disabled");
                }
        }

        private void requireValue(

                        String value,

                        String message) {

                if (value == null || value.isBlank()) {

                        throw new AtlasValidationException(message);
                }
        }

        private long flag(boolean value) {

                return value ? 1L : 0L;
        }
}