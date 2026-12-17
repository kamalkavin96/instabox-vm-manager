package com.kamalkavin96.backend.mongodb.atlas.organization.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationResponse;
import com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationSummaryResponse;
import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.mapper.AtlasOrganizationMapper;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;
import com.kamalkavin96.backend.mongodb.atlas.organization.specification.AtlasOrganizationSpecification;

import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;

import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;

import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasDeleteResponse;
import com.kamalkavin96.backend.mongodb.atlas.common.dto.AtlasPageResponse;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.statistics.AtlasStatisticsService;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasResourceNotFoundException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.kamalkavin96.backend.mongodb.atlas.sync.AtlasSyncCoordinator;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasOrganizationSyncResult;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasOrganizationService {

        private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(

                        "organizationName",

                        "organizationId",

                        "resourceStatus",

                        "syncStatus",

                        "createdAt",

                        "updatedAt",

                        "syncedAt");

        private final AtlasAccountRepository accountRepository;

        private final AtlasOrganizationRepository organizationRepository;

        private final AtlasProjectRepository projectRepository;

        private final AtlasClusterRepository clusterRepository;

        private final AtlasClusterConnectionRepository connectionRepository;

        private final AtlasOrganizationMapper organizationMapper;

        private final AtlasOrganizationSyncService organizationSyncService;

        private final AtlasOrganizationDeletionService deletionService;

        private final AtlasSyncCoordinator syncCoordinator;

        private final AtlasStatisticsService statisticsService;

        // ==================================================
        // LIST ORGANIZATIONS
        // ==================================================

        public AtlasPageResponse<AtlasOrganizationResponse> getOrganizations(

                        UUID accountId,

                        String search,

                        AtlasResourceStatus resourceStatus,

                        AtlasSyncStatus syncStatus,

                        int page,

                        int size,

                        String sortBy,

                        String sortDirection) {

                validatePagination(page, size);

                if (accountId != null) {

                        requireAccount(accountId);
                }

                if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {

                        throw new AtlasValidationException(
                                        "Unsupported organization sort field");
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

                Page<AtlasOrganizationEntity> organizations = organizationRepository.findAll(

                                AtlasOrganizationSpecification.filter(

                                                accountId,

                                                search,

                                                resourceStatus,

                                                syncStatus),

                                pageable);

                return AtlasPageResponse.from(

                                organizations,

                                organizationMapper::toResponse);
        }

        // ==================================================
        // GET ORGANIZATION DETAILS
        // ==================================================

        public AtlasOrganizationResponse getOrganization(
                        UUID organizationId) {

                return organizationMapper.toResponse(

                                requireOrganization(organizationId));
        }

        // ==================================================
        // SYNCHRONIZE INDIVIDUAL ORGANIZATION
        // ==================================================

        public AtlasOrganizationSyncResult syncOrganization(
                        UUID organizationId) {

                AtlasOrganizationEntity organization = requireOrganization(organizationId);

                UUID accountId = organization.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return organizationSyncService
                                                        .syncOrganization(organizationId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE ORGANIZATIONS FOR AN ACCOUNT
        // ==================================================

        public AtlasOrganizationSyncResult syncAccountOrganizations(
                        UUID accountId) {

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return organizationSyncService
                                                        .syncAccountOrganizations(accountId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE ALL ORGANIZATIONS
        // ==================================================

        public AtlasOrganizationSyncResult syncAllOrganizations(
                        UUID accountId) {

                // Account-specific synchronization.

                if (accountId != null) {

                        return syncAccountOrganizations(accountId);
                }

                // Global synchronization.

                List<AtlasAccountEntity> accounts = accountRepository.findAllByEnabledTrue();

                AtlasOrganizationSyncResult result = AtlasOrganizationSyncResult.empty();

                for (AtlasAccountEntity account : accounts) {

                        try {

                                AtlasOrganizationSyncResult accountResult = syncAccountOrganizations(
                                                account.getId());

                                result = result.merge(accountResult);

                        } catch (RuntimeException exception) {

                                log.warn(

                                                "Atlas organization sync failed: accountId={}, errorType={}",

                                                account.getId(),

                                                exception.getClass().getSimpleName());

                                result = result.merge(

                                                AtlasOrganizationSyncResult.failedResult());
                        }
                }

                return result;
        }

        // ==================================================
        // DELETE LOCAL ORGANIZATION
        // ==================================================

        public AtlasDeleteResponse deleteOrganization(
                        UUID organizationId) {

                AtlasOrganizationEntity organization = requireOrganization(organizationId);

                UUID accountId = organization.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> deletionService.deleteLocalOrganization(

                                                accountId,

                                                organizationId));
        }

        // ==================================================
        // GLOBAL OR ACCOUNT-SCOPED SUMMARY
        // ==================================================

        public AtlasOrganizationSummaryResponse getSummary(
                        UUID accountId) {

                if (accountId != null
                                && !accountRepository.existsById(accountId)) {

                        throw new AtlasResourceNotFoundException(

                                        "Atlas account",

                                        accountId);
                }

                return statisticsService.getOrganizationSummary(

                                accountId,

                                null);
        }

        // ==================================================
        // GLOBAL ORGANIZATION SUMMARY
        // ==================================================

        private AtlasOrganizationSummaryResponse getGlobalSummary() {

                return new AtlasOrganizationSummaryResponse(

                                null,

                                null,

                                organizationRepository.count(),

                                organizationRepository.countByResourceStatus(
                                                AtlasResourceStatus.ACTIVE),

                                organizationRepository.countByResourceStatus(
                                                AtlasResourceStatus.UNAVAILABLE),

                                organizationRepository.countByResourceStatus(
                                                AtlasResourceStatus.UNKNOWN),

                                organizationRepository.countBySyncStatus(
                                                AtlasSyncStatus.SUCCESS),

                                organizationRepository.countBySyncStatus(
                                                AtlasSyncStatus.SYNCING),

                                organizationRepository.countBySyncStatus(
                                                AtlasSyncStatus.PARTIAL_SUCCESS),

                                organizationRepository.countBySyncStatus(
                                                AtlasSyncStatus.FAILED),

                                projectRepository.count(),

                                clusterRepository.count(),

                                clusterRepository.countByDeploymentType(
                                                AtlasDeploymentType.FREE),

                                clusterRepository.countByDeploymentType(
                                                AtlasDeploymentType.FLEX),

                                clusterRepository.countByDeploymentType(
                                                AtlasDeploymentType.DEDICATED),

                                clusterRepository.countByDeploymentType(
                                                AtlasDeploymentType.UNKNOWN),

                                connectionRepository.count());
        }

        // ==================================================
        // ACCOUNT-SCOPED ORGANIZATION SUMMARY
        // ==================================================

        private AtlasOrganizationSummaryResponse getAccountScopedSummary(UUID accountId) {

                return new AtlasOrganizationSummaryResponse(

                                accountId,

                                null,

                                organizationRepository.countByAccountId(
                                                accountId),

                                organizationRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.ACTIVE),

                                organizationRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.UNAVAILABLE),

                                organizationRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.UNKNOWN),

                                organizationRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.SUCCESS),

                                organizationRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.SYNCING),

                                organizationRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.PARTIAL_SUCCESS),

                                organizationRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.FAILED),

                                projectRepository.countByAccountId(
                                                accountId),

                                clusterRepository.countByAccountId(
                                                accountId),

                                clusterRepository.countByAccountIdAndDeploymentType(

                                                accountId,

                                                AtlasDeploymentType.FREE),

                                clusterRepository.countByAccountIdAndDeploymentType(

                                                accountId,

                                                AtlasDeploymentType.FLEX),

                                clusterRepository.countByAccountIdAndDeploymentType(

                                                accountId,

                                                AtlasDeploymentType.DEDICATED),

                                clusterRepository.countByAccountIdAndDeploymentType(

                                                accountId,

                                                AtlasDeploymentType.UNKNOWN),

                                connectionRepository.countByAccountId(
                                                accountId));
        }

        // ==================================================
        // INDIVIDUAL ORGANIZATION SUMMARY
        // ==================================================

        public AtlasOrganizationSummaryResponse getOrganizationSummary(
                        UUID organizationId) {

                AtlasOrganizationEntity organization = organizationRepository.findById(organizationId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas organization",

                                                                organizationId));

                return statisticsService.getOrganizationSummary(

                                organization.getAccountId(),

                                organization.getId());
        }
        // ==================================================
        // REQUIRE ORGANIZATION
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
        // REQUIRE ACCOUNT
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
        // REQUIRE ENABLED ACCOUNT
        // ==================================================

        private void requireEnabledAccount(UUID accountId) {

                AtlasAccountEntity account = requireAccount(accountId);

                if (!account.isEnabled()) {

                        throw new AtlasConflictException(
                                        "Parent Atlas account is disabled");
                }
        }

        // ==================================================
        // VALIDATE PAGINATION
        // ==================================================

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

        private long flag(boolean value) {

                return value ? 1L : 0L;
        }
}