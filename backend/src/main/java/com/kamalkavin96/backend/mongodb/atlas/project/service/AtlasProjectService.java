package com.kamalkavin96.backend.mongodb.atlas.project.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectResponse;
import com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectSummaryResponse;
import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.mapper.AtlasProjectMapper;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;
import com.kamalkavin96.backend.mongodb.atlas.project.specification.AtlasProjectSpecification;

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
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasProjectSyncResult;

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
public class AtlasProjectService {

        private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(

                        "projectName",

                        "projectId",

                        "resourceStatus",

                        "syncStatus",

                        "atlasCreatedAt",

                        "createdAt",

                        "updatedAt",

                        "syncedAt");

        private final AtlasAccountRepository accountRepository;

        private final AtlasOrganizationRepository organizationRepository;

        private final AtlasProjectRepository projectRepository;

        private final AtlasClusterRepository clusterRepository;

        private final AtlasClusterConnectionRepository connectionRepository;

        private final AtlasProjectMapper projectMapper;

        private final AtlasProjectSyncService projectSyncService;

        private final AtlasProjectDeletionService deletionService;

        private final AtlasSyncCoordinator syncCoordinator;

        private final AtlasStatisticsService statisticsService;

        // ==================================================
        // LIST PROJECTS
        // ==================================================

        public AtlasPageResponse<AtlasProjectResponse> getProjects(

                        UUID accountId,

                        UUID organizationId,

                        String search,

                        AtlasResourceStatus resourceStatus,

                        AtlasSyncStatus syncStatus,

                        int page,

                        int size,

                        String sortBy,

                        String sortDirection) {

                validatePagination(page, size);

                validateScope(accountId, organizationId);

                if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {

                        throw new AtlasValidationException(
                                        "Unsupported project sort field");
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

                Page<AtlasProjectEntity> projects = projectRepository.findAll(

                                AtlasProjectSpecification.filter(

                                                accountId,

                                                organizationId,

                                                search,

                                                resourceStatus,

                                                syncStatus),

                                pageable);

                return AtlasPageResponse.from(

                                projects,

                                projectMapper::toResponse);
        }

        // ==================================================
        // GET PROJECT DETAILS
        // ==================================================

        public AtlasProjectResponse getProject(UUID projectId) {

                return projectMapper.toResponse(

                                requireProject(projectId));
        }

        // ==================================================
        // SYNCHRONIZE INDIVIDUAL PROJECT
        // ==================================================

        public AtlasProjectSyncResult syncProject(UUID projectId) {

                AtlasProjectEntity project = requireProject(projectId);

                UUID accountId = project.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return projectSyncService.syncProject(
                                                        projectId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE PROJECTS UNDER AN ORGANIZATION
        // ==================================================

        public AtlasProjectSyncResult syncOrganizationProjects(
                        UUID organizationId) {

                AtlasOrganizationEntity organization = requireOrganization(organizationId);

                UUID accountId = organization.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return projectSyncService
                                                        .syncOrganizationProjects(
                                                                        organizationId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE PROJECTS UNDER AN ACCOUNT
        // ==================================================

        public AtlasProjectSyncResult syncAccountProjects(
                        UUID accountId) {

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        List<AtlasOrganizationEntity> organizations = organizationRepository
                                                        .findAllByAccountId(accountId);

                                        AtlasProjectSyncResult result = AtlasProjectSyncResult.empty();

                                        for (AtlasOrganizationEntity organization : organizations) {

                                                try {

                                                        AtlasProjectSyncResult organizationResult = projectSyncService
                                                                        .syncOrganizationProjects(
                                                                                        organization.getId());

                                                        result = result.merge(organizationResult);

                                                } catch (RuntimeException exception) {

                                                        log.warn(

                                                                        "Atlas project sync failed: accountId={}, organizationId={}, errorType={}",

                                                                        accountId,

                                                                        organization.getId(),

                                                                        exception.getClass()
                                                                                        .getSimpleName());

                                                        result = result.merge(

                                                                        AtlasProjectSyncResult.failedResult());
                                                }
                                        }

                                        return result;
                                });
        }

        // ==================================================
        // SYNCHRONIZE ALL PROJECTS
        // ==================================================

        public AtlasProjectSyncResult syncAllProjects(

                        UUID accountId,

                        UUID organizationId) {

                validateScope(accountId, organizationId);

                // Organization-specific synchronization.

                if (organizationId != null) {

                        return syncOrganizationProjects(
                                        organizationId);
                }

                // Account-specific synchronization.

                if (accountId != null) {

                        return syncAccountProjects(accountId);
                }

                // Global synchronization.

                List<AtlasAccountEntity> accounts = accountRepository.findAllByEnabledTrue();

                AtlasProjectSyncResult result = AtlasProjectSyncResult.empty();

                for (AtlasAccountEntity account : accounts) {

                        try {

                                AtlasProjectSyncResult accountResult = syncAccountProjects(
                                                account.getId());

                                result = result.merge(accountResult);

                        } catch (RuntimeException exception) {

                                log.warn(

                                                "Atlas project sync failed: accountId={}, errorType={}",

                                                account.getId(),

                                                exception.getClass().getSimpleName());

                                result = result.merge(

                                                AtlasProjectSyncResult.failedResult());
                        }
                }

                return result;
        }

        // ==================================================
        // DELETE LOCAL PROJECT
        // ==================================================

        public AtlasDeleteResponse deleteProject(UUID projectId) {

                AtlasProjectEntity project = requireProject(projectId);

                UUID accountId = project.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> deletionService.deleteLocalProject(

                                                accountId,

                                                projectId));
        }

        // ==================================================
        // GLOBAL OR PARENT-SCOPED SUMMARY
        // ==================================================

        public AtlasProjectSummaryResponse getSummary(

                        UUID accountId,

                        UUID organizationId) {

                UUID resolvedAccountId = accountId;

                if (organizationId != null) {

                        AtlasOrganizationEntity organization = organizationRepository.findById(organizationId)

                                        .orElseThrow(

                                                        () -> new AtlasResourceNotFoundException(

                                                                        "Atlas organization",

                                                                        organizationId));

                        if (accountId != null
                                        && !accountId.equals(
                                                        organization.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Organization does not belong to the specified account");
                        }

                        resolvedAccountId = organization.getAccountId();
                }

                if (resolvedAccountId != null
                                && !accountRepository.existsById(resolvedAccountId)) {

                        throw new AtlasResourceNotFoundException(

                                        "Atlas account",

                                        resolvedAccountId);
                }

                return statisticsService.getProjectSummary(

                                resolvedAccountId,

                                organizationId,

                                null);
        }
        // ==================================================
        // GLOBAL PROJECT SUMMARY
        // ==================================================

        private AtlasProjectSummaryResponse getGlobalSummary() {

                return new AtlasProjectSummaryResponse(

                                null,

                                null,

                                null,

                                projectRepository.count(),

                                projectRepository.countByResourceStatus(
                                                AtlasResourceStatus.ACTIVE),

                                projectRepository.countByResourceStatus(
                                                AtlasResourceStatus.UNAVAILABLE),

                                projectRepository.countByResourceStatus(
                                                AtlasResourceStatus.UNKNOWN),

                                projectRepository.countBySyncStatus(
                                                AtlasSyncStatus.SUCCESS),

                                projectRepository.countBySyncStatus(
                                                AtlasSyncStatus.SYNCING),

                                projectRepository.countBySyncStatus(
                                                AtlasSyncStatus.PARTIAL_SUCCESS),

                                projectRepository.countBySyncStatus(
                                                AtlasSyncStatus.FAILED),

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
        // ACCOUNT-SCOPED PROJECT SUMMARY
        // ==================================================

        private AtlasProjectSummaryResponse getAccountScopedSummary(
                        UUID accountId) {

                return new AtlasProjectSummaryResponse(

                                accountId,

                                null,

                                null,

                                projectRepository.countByAccountId(
                                                accountId),

                                projectRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.ACTIVE),

                                projectRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.UNAVAILABLE),

                                projectRepository.countByAccountIdAndResourceStatus(

                                                accountId,

                                                AtlasResourceStatus.UNKNOWN),

                                projectRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.SUCCESS),

                                projectRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.SYNCING),

                                projectRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.PARTIAL_SUCCESS),

                                projectRepository.countByAccountIdAndSyncStatus(

                                                accountId,

                                                AtlasSyncStatus.FAILED),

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
        // ORGANIZATION-SCOPED PROJECT SUMMARY
        // ==================================================

        private AtlasProjectSummaryResponse getOrganizationScopedSummary(
                        AtlasOrganizationEntity organization) {

                UUID organizationId = organization.getId();

                return new AtlasProjectSummaryResponse(

                                organization.getAccountId(),

                                organizationId,

                                null,

                                projectRepository.countByOrganizationId(
                                                organizationId),

                                projectRepository.countByOrganizationIdAndResourceStatus(

                                                organizationId,

                                                AtlasResourceStatus.ACTIVE),

                                projectRepository.countByOrganizationIdAndResourceStatus(

                                                organizationId,

                                                AtlasResourceStatus.UNAVAILABLE),

                                projectRepository.countByOrganizationIdAndResourceStatus(

                                                organizationId,

                                                AtlasResourceStatus.UNKNOWN),

                                projectRepository.countByOrganizationIdAndSyncStatus(

                                                organizationId,

                                                AtlasSyncStatus.SUCCESS),

                                projectRepository.countByOrganizationIdAndSyncStatus(

                                                organizationId,

                                                AtlasSyncStatus.SYNCING),

                                projectRepository.countByOrganizationIdAndSyncStatus(

                                                organizationId,

                                                AtlasSyncStatus.PARTIAL_SUCCESS),

                                projectRepository.countByOrganizationIdAndSyncStatus(

                                                organizationId,

                                                AtlasSyncStatus.FAILED),

                                clusterRepository.countByOrganizationId(
                                                organizationId),

                                clusterRepository.countByOrganizationIdAndDeploymentType(

                                                organizationId,

                                                AtlasDeploymentType.FREE),

                                clusterRepository.countByOrganizationIdAndDeploymentType(

                                                organizationId,

                                                AtlasDeploymentType.FLEX),

                                clusterRepository.countByOrganizationIdAndDeploymentType(

                                                organizationId,

                                                AtlasDeploymentType.DEDICATED),

                                clusterRepository.countByOrganizationIdAndDeploymentType(

                                                organizationId,

                                                AtlasDeploymentType.UNKNOWN),

                                connectionRepository.countByOrganizationId(
                                                organizationId));
        }

        // ==================================================
        // INDIVIDUAL PROJECT SUMMARY
        // ==================================================

        public AtlasProjectSummaryResponse getProjectSummary(
                        UUID projectId) {

                AtlasProjectEntity project = projectRepository.findById(projectId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas project",

                                                                projectId));

                return statisticsService.getProjectSummary(

                                project.getAccountId(),

                                project.getOrganizationId(),

                                project.getId());
        }
        // ==================================================
        // VALIDATE PARENT SCOPE
        // ==================================================

        private void validateScope(

                        UUID accountId,

                        UUID organizationId) {

                if (accountId != null) {

                        requireAccount(accountId);
                }

                if (organizationId != null) {

                        AtlasOrganizationEntity organization = requireOrganization(organizationId);

                        if (accountId != null

                                        && !accountId.equals(
                                                        organization.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Organization does not belong to the selected account");
                        }
                }
        }

        // ==================================================
        // REQUIRE PROJECT
        // ==================================================

        private AtlasProjectEntity requireProject(UUID projectId) {

                return projectRepository.findById(projectId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas project",

                                                                projectId));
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

        private AtlasAccountEntity requireAccount(UUID accountId) {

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