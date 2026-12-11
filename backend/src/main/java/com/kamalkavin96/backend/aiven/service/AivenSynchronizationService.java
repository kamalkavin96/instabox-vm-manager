package com.kamalkavin96.backend.aiven.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.util.Assert;

import org.springframework.dao.DataIntegrityViolationException;

import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.constant.AivenSyncScope;

import com.kamalkavin96.backend.aiven.exception.AivenException;

import com.kamalkavin96.backend.aiven.entity.AivenAccountEntity;
import com.kamalkavin96.backend.aiven.entity.AivenProjectEntity;

import com.kamalkavin96.backend.aiven.repository.AivenAccountRepository;
import com.kamalkavin96.backend.aiven.repository.AivenProjectRepository;

import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;
import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.OrganizationSnapshot;

import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.ProjectSnapshot;

import com.kamalkavin96.backend.aiven.dto.response.AivenSyncResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenBulkSyncResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AivenSynchronizationService {

        // =========================================================
        // REPOSITORIES
        // =========================================================

        private final AivenAccountRepository accountRepository;

        private final AivenProjectRepository projectRepository;

        // =========================================================
        // SERVICES
        // =========================================================

        private final AivenAccountTokenService accountTokenService;

        private final AivenOrganizationAccountResolver accountResolver;

        private final AivenSyncFetchService syncFetchService;

        private final AivenPersistenceService persistenceService;

        // =========================================================
        // SYNC ALL ACCOUNTS
        // =========================================================

        public AivenBulkSyncResponse syncAllAccounts() {

                Instant startedAt = Instant.now();

                List<String> accountIds = accountRepository

                                .findAll()

                                .stream()

                                .map(AivenAccountEntity::getUserId)

                                .sorted()

                                .toList();

                List<AivenSyncResponse> results = new ArrayList<>(accountIds.size());

                log.info(
                                "Starting synchronization for {} Aiven accounts",
                                accountIds.size());

                for (String userId : accountIds) {

                        Instant accountStartedAt = Instant.now();

                        try {

                                results.add(
                                                syncAccount(userId));

                        } catch (RuntimeException exception) {

                                results.add(
                                                failure(
                                                                AivenSyncScope.ACCOUNT,
                                                                userId,
                                                                exception,
                                                                accountStartedAt));
                        }
                }

                AivenBulkSyncResponse response = AivenBulkSyncResponse.from(
                                results,
                                startedAt);

                log.info(
                                "Bulk Aiven synchronization completed. "
                                                + "Total: {}, Successful: {}, "
                                                + "Failed: {}, Duration: {} ms",

                                response.totalAccounts(),

                                response.successfulAccounts(),

                                response.failedAccounts(),

                                response.durationMs());

                return response;
        }

        // =========================================================
        // SYNC PARTICULAR ACCOUNT
        // =========================================================

        public AivenSyncResponse syncAccount(
                        String userId) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                Instant startedAt = Instant.now();

                log.info(
                                "Starting Aiven account synchronization: {}",
                                userId);

                // Resolve stored API token.

                String apiToken = accountTokenService.getToken(userId);

                // Fetch complete account hierarchy.

                AivenSyncSnapshot snapshot = syncFetchService.fetchAccount(apiToken);

                // Persist complete hierarchy.

                AivenPersistenceResult result = persistenceService.syncAccountHierarchy(
                                userId,
                                snapshot);

                return success(
                                AivenSyncScope.ACCOUNT,
                                userId,
                                result,
                                startedAt);
        }

        // =========================================================
        // SYNC ORGANIZATION - AUTOMATIC ACCOUNT SELECTION
        // =========================================================

        public AivenSyncResponse syncOrganization(
                        String organizationId) {

                Assert.hasText(
                                organizationId,
                                "Organization ID is required");

                Instant startedAt = Instant.now();

                String userId = accountResolver.resolveAccount(
                                organizationId);

                return executeOrganizationSync(
                                userId,
                                organizationId,
                                startedAt);
        }

        // =========================================================
        // SYNC ORGANIZATION - PARTICULAR ACCOUNT
        // =========================================================

        public AivenSyncResponse syncOrganization(
                        String userId,
                        String organizationId) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                Assert.hasText(
                                organizationId,
                                "Organization ID is required");

                Instant startedAt = Instant.now();

                return executeOrganizationSync(
                                userId,
                                organizationId,
                                startedAt);
        }

        // =========================================================
        // EXECUTE ORGANIZATION SYNCHRONIZATION
        // =========================================================

        private AivenSyncResponse executeOrganizationSync(
                        String userId,
                        String organizationId,
                        Instant startedAt) {

                // Validate registered account access.

                accountResolver.validateAccount(
                                userId,
                                organizationId);

                log.info(
                                "Starting Aiven organization synchronization: {}",
                                organizationId);

                // Resolve API token.

                String apiToken = accountTokenService.getTokenForOrganization(
                                userId,
                                organizationId);

                // Fetch organization hierarchy.

                OrganizationSnapshot snapshot = syncFetchService.fetchOrganization(
                                apiToken,
                                organizationId);

                // Persist organization, projects and services.

                AivenPersistenceResult result = persistenceService.syncOrganizationHierarchy(
                                userId,
                                organizationId,
                                snapshot);

                return success(
                                AivenSyncScope.ORGANIZATION,
                                organizationId,
                                result,
                                startedAt);
        }

        // =========================================================
        // SYNC PROJECT - AUTOMATIC ACCOUNT SELECTION
        // =========================================================

        public AivenSyncResponse syncProject(
                        String projectId) {

                Assert.hasText(
                                projectId,
                                "Project ID is required");

                Instant startedAt = Instant.now();

                AivenProjectEntity project = requireProject(projectId);

                String organizationId = project.getOrganizationId();

                String userId = accountResolver.resolveAccount(
                                organizationId);

                return executeProjectSync(
                                userId,
                                organizationId,
                                projectId,
                                startedAt);
        }

        // =========================================================
        // SYNC PROJECT - PARTICULAR ACCOUNT
        // =========================================================

        public AivenSyncResponse syncProject(
                        String userId,
                        String projectId) {

                Assert.hasText(
                                userId,
                                "Account user ID is required");

                Assert.hasText(
                                projectId,
                                "Project ID is required");

                Instant startedAt = Instant.now();

                AivenProjectEntity project = requireProject(projectId);

                return executeProjectSync(
                                userId,
                                project.getOrganizationId(),
                                projectId,
                                startedAt);
        }

        // =========================================================
        // EXECUTE PROJECT SYNCHRONIZATION
        // =========================================================

        private AivenSyncResponse executeProjectSync(
                        String userId,
                        String organizationId,
                        String projectId,
                        Instant startedAt) {

                // Validate registered account access.

                accountResolver.validateAccount(
                                userId,
                                organizationId);

                log.info(
                                "Starting Aiven project synchronization: {}",
                                projectId);

                // Resolve API token.

                String apiToken = accountTokenService.getTokenForOrganization(
                                userId,
                                organizationId);

                // Fetch project and services.

                ProjectSnapshot snapshot = syncFetchService.fetchProject(
                                apiToken,
                                organizationId,
                                projectId);

                // Persist project and services.

                AivenPersistenceResult result = persistenceService.syncProjectHierarchy(
                                userId,
                                organizationId,
                                projectId,
                                snapshot);

                return success(
                                AivenSyncScope.PROJECT,
                                projectId,
                                result,
                                startedAt);
        }

        // =========================================================
        // REQUIRE PROJECT
        // =========================================================

        private AivenProjectEntity requireProject(
                        String projectId) {

                return projectRepository

                                .findByProjectId(projectId)

                                .orElseThrow(() -> new AivenException(
                                                AivenErrorCode.PROJECT_NOT_FOUND));
        }

        // =========================================================
        // SUCCESS RESPONSE
        // =========================================================

        private AivenSyncResponse success(
                        AivenSyncScope scope,
                        String resourceId,
                        AivenPersistenceResult result,
                        Instant startedAt) {

                AivenSyncResponse response = AivenSyncResponse.success(
                                scope,
                                resourceId,
                                result,
                                startedAt);

                log.info(
                                "Aiven synchronization completed. "
                                                + "Scope: {}, Resource: {}, "
                                                + "Processed: {}, Duration: {} ms",

                                scope,

                                resourceId,

                                result.total(),

                                response.durationMs());

                return response;
        }

        // =========================================================
        // FAILURE RESPONSE
        // =========================================================

        private AivenSyncResponse failure(
                        AivenSyncScope scope,
                        String resourceId,
                        RuntimeException exception,
                        Instant startedAt) {

                AivenErrorCode errorCode = resolveErrorCode(exception);

                // Never log raw provider responses or credentials.

                log.warn(
                                "Aiven synchronization failed. "
                                                + "Scope: {}, Resource: {}, ErrorCode: {}",

                                scope,

                                resourceId,

                                errorCode.name());

                return AivenSyncResponse.failure(

                                scope,

                                resourceId,

                                errorCode.getMessage(),

                                startedAt);
        }

        // =========================================================
        // ERROR CODE RESOLUTION
        // =========================================================

        private AivenErrorCode resolveErrorCode(
                        RuntimeException exception) {

                // Business exceptions.

                if (exception instanceof AivenException aivenException) {

                        return aivenException.getErrorCode();
                }

                // Provider HTTP response exceptions.

                if (exception instanceof RestClientResponseException provider) {

                        return switch (provider.getStatusCode().value()) {

                                case 401 ->
                                        AivenErrorCode.PROVIDER_AUTHENTICATION_FAILED;

                                case 403 ->
                                        AivenErrorCode.PROVIDER_ACCESS_DENIED;

                                case 429 ->
                                        AivenErrorCode.PROVIDER_RATE_LIMITED;

                                case 502, 503, 504 ->
                                        AivenErrorCode.PROVIDER_UNAVAILABLE;

                                default ->
                                        AivenErrorCode.PROVIDER_REQUEST_FAILED;
                        };
                }

                // Provider network exceptions.

                if (exception instanceof ResourceAccessException) {

                        return AivenErrorCode.PROVIDER_UNAVAILABLE;
                }

                // Other REST client exceptions.

                if (exception instanceof RestClientException) {

                        return AivenErrorCode.PROVIDER_REQUEST_FAILED;
                }

                // Database constraint violations.

                if (exception instanceof DataIntegrityViolationException) {

                        return AivenErrorCode.DATABASE_CONFLICT;
                }

                // Invalid request arguments.

                if (exception instanceof IllegalArgumentException) {

                        return AivenErrorCode.INVALID_REQUEST;
                }

                // Unexpected exceptions.

                return AivenErrorCode.INTERNAL_ERROR;
        }
}