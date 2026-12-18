package com.kamalkavin96.backend.mongodb.atlas.cluster.service;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;
import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;

import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;
import com.kamalkavin96.backend.mongodb.atlas.organization.repository.AtlasOrganizationRepository;

import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;

import com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterResponse;
import com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterSummaryResponse;
import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.mapper.AtlasClusterMapper;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;
import com.kamalkavin96.backend.mongodb.atlas.cluster.specification.AtlasClusterSpecification;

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
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasResourceSyncResult;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AtlasClusterService {

        private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(

                        "clusterName",
                        "clusterId",
                        "clusterType",
                        "deploymentType",
                        "providerName",
                        "regionName",
                        "instanceSize",
                        "mongoDbVersion",
                        "stateName",
                        "diskSizeGb",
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

        private final AtlasClusterMapper clusterMapper;

        private final AtlasClusterSyncService clusterSyncService;

        private final AtlasClusterDeletionService deletionService;

        private final AtlasSyncCoordinator syncCoordinator;

        private final AtlasStatisticsService statisticsService;

        // ==================================================
        // LIST CLUSTERS
        // ==================================================

        public AtlasPageResponse<AtlasClusterResponse> getClusters(

                        UUID accountId,
                        UUID organizationId,
                        UUID projectId,

                        String search,

                        AtlasDeploymentType deploymentType,

                        String providerName,
                        String regionName,
                        String instanceSize,
                        String clusterType,
                        String stateName,

                        Boolean paused,
                        Boolean backupEnabled,

                        AtlasResourceStatus resourceStatus,
                        AtlasSyncStatus syncStatus,

                        int page,
                        int size,

                        String sortBy,
                        String sortDirection) {

                validatePagination(page, size);

                ClusterScope scope = resolveScope(

                                accountId,
                                organizationId,
                                projectId);

                if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {

                        throw new AtlasValidationException(
                                        "Unsupported cluster sort field");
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

                Page<AtlasClusterEntity> clusters = clusterRepository.findAll(

                                AtlasClusterSpecification.filter(

                                                scope.accountId(),
                                                scope.organizationId(),
                                                scope.projectId(),

                                                search,

                                                deploymentType,

                                                providerName,
                                                regionName,
                                                instanceSize,
                                                clusterType,
                                                stateName,

                                                paused,
                                                backupEnabled,

                                                resourceStatus,
                                                syncStatus),

                                pageable);

                return AtlasPageResponse.from(

                                clusters,

                                clusterMapper::toResponse);
        }

        // ==================================================
        // GET CLUSTER DETAILS
        // ==================================================

        public AtlasClusterResponse getCluster(UUID clusterId) {

                return clusterMapper.toResponse(

                                requireCluster(clusterId));
        }

        // ==================================================
        // SYNCHRONIZE INDIVIDUAL CLUSTER
        // ==================================================

        public AtlasResourceSyncResult syncCluster(UUID clusterId) {

                AtlasClusterEntity cluster = requireCluster(clusterId);

                UUID accountId = cluster.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return clusterSyncService.syncCluster(
                                                        clusterId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE CLUSTERS UNDER A PROJECT
        // ==================================================

        public AtlasResourceSyncResult syncProjectClusters(
                        UUID projectId) {

                AtlasProjectEntity project = requireProject(projectId);

                UUID accountId = project.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        return clusterSyncService
                                                        .syncProjectClusters(projectId);
                                });
        }

        // ==================================================
        // SYNCHRONIZE CLUSTERS UNDER AN ORGANIZATION
        // ==================================================

        public AtlasResourceSyncResult syncOrganizationClusters(
                        UUID organizationId) {

                AtlasOrganizationEntity organization = requireOrganization(organizationId);

                UUID accountId = organization.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        List<AtlasProjectEntity> projects = projectRepository.findAllByOrganizationId(
                                                        organizationId);

                                        return syncProjects(
                                                        accountId,
                                                        projects);
                                });
        }

        // ==================================================
        // SYNCHRONIZE CLUSTERS UNDER AN ACCOUNT
        // ==================================================

        public AtlasResourceSyncResult syncAccountClusters(
                        UUID accountId) {

                return syncCoordinator.execute(

                                accountId,

                                () -> {

                                        requireEnabledAccount(accountId);

                                        List<AtlasProjectEntity> projects = projectRepository.findAllByAccountId(
                                                        accountId);

                                        return syncProjects(
                                                        accountId,
                                                        projects);
                                });
        }

        // ==================================================
        // INTERNAL PROJECT ITERATION
        // ==================================================

        private AtlasResourceSyncResult syncProjects(
                        UUID accountId,
                        List<AtlasProjectEntity> projects) {

                AtlasResourceSyncResult result = AtlasResourceSyncResult.empty();

                log.info(
                                "Starting Atlas cluster synchronization: accountId={}, totalProjects={}",
                                accountId,
                                projects.size());

                for (AtlasProjectEntity project : projects) {

                        try {

                                if (!accountId.equals(project.getAccountId())) {

                                        throw new AtlasConflictException(
                                                        "Project account scope mismatch");
                                }

                                log.info(
                                                "Synchronizing Atlas project clusters: accountId={}, projectId={}",
                                                accountId,
                                                project.getId());

                                AtlasResourceSyncResult projectResult = clusterSyncService.syncProjectClusters(
                                                project.getId());

                                log.info(
                                                "Atlas project cluster sync completed: projectId={}, result={}",
                                                project.getId(),
                                                projectResult);

                                result = result.merge(projectResult);

                        } catch (RuntimeException exception) {

                                log.error(
                                                "Atlas project cluster synchronization failed: accountId={}, projectId={}",
                                                accountId,
                                                project.getId(),
                                                exception);

                                result = result.merge(
                                                AtlasResourceSyncResult.failedResult());
                        }
                }

                log.info(
                                "Atlas account project cluster synchronization completed: accountId={}, result={}",
                                accountId,
                                result);

                return result;
        }
        // ==================================================
        // SYNCHRONIZE ALL CLUSTERS
        // ==================================================

        public AtlasResourceSyncResult syncAllClusters(
                        UUID accountId,
                        UUID organizationId,
                        UUID projectId) {

                ClusterScope scope = resolveScope(
                                accountId,
                                organizationId,
                                projectId);

                if (scope.projectId() != null) {

                        return syncProjectClusters(scope.projectId());
                }

                if (scope.organizationId() != null) {

                        return syncOrganizationClusters(
                                        scope.organizationId());
                }

                if (scope.accountId() != null) {

                        return syncAccountClusters(scope.accountId());
                }

                List<AtlasAccountEntity> accounts = accountRepository.findAllByEnabledTrue();

                AtlasResourceSyncResult result = AtlasResourceSyncResult.empty();

                log.info(
                                "Starting global Atlas cluster synchronization: totalAccounts={}",
                                accounts.size());

                for (AtlasAccountEntity account : accounts) {

                        try {

                                log.info(
                                                "Synchronizing Atlas account clusters: accountId={}",
                                                account.getId());

                                AtlasResourceSyncResult accountResult = syncAccountClusters(account.getId());

                                log.info(
                                                "Atlas account cluster synchronization completed: accountId={}, result={}",
                                                account.getId(),
                                                accountResult);

                                result = result.merge(accountResult);

                        } catch (RuntimeException exception) {

                                log.error(
                                                "Atlas account cluster synchronization failed: accountId={}",
                                                account.getId(),
                                                exception);

                                result = result.merge(
                                                AtlasResourceSyncResult.failedResult());
                        }
                }

                log.info(
                                "Global Atlas cluster synchronization completed: result={}",
                                result);

                return result;
        }
        // ==================================================
        // DELETE LOCAL CLUSTER
        // ==================================================

        public AtlasDeleteResponse deleteCluster(UUID clusterId) {

                AtlasClusterEntity cluster = requireCluster(clusterId);

                UUID accountId = cluster.getAccountId();

                return syncCoordinator.execute(

                                accountId,

                                () -> deletionService.deleteLocalCluster(

                                                accountId,

                                                clusterId));
        }

        // ==================================================
        // GLOBAL OR PARENT-SCOPED SUMMARY
        // ==================================================

        public AtlasClusterSummaryResponse getSummary(

                        UUID accountId,

                        UUID organizationId,

                        UUID projectId) {

                UUID resolvedAccountId = accountId;

                UUID resolvedOrganizationId = organizationId;

                // Resolve project scope.

                if (projectId != null) {

                        AtlasProjectEntity project = projectRepository.findById(projectId)

                                        .orElseThrow(

                                                        () -> new AtlasResourceNotFoundException(

                                                                        "Atlas project",

                                                                        projectId));

                        if (accountId != null
                                        && !accountId.equals(project.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Project does not belong to the specified account");
                        }

                        if (organizationId != null
                                        && !organizationId.equals(
                                                        project.getOrganizationId())) {

                                throw new AtlasValidationException(
                                                "Project does not belong to the specified organization");
                        }

                        resolvedAccountId = project.getAccountId();

                        resolvedOrganizationId = project.getOrganizationId();
                }

                // Resolve organization scope.

                if (resolvedOrganizationId != null) {

                        AtlasOrganizationEntity organization = organizationRepository.findById(
                                        resolvedOrganizationId).orElseThrow(

                                                        () -> new AtlasResourceNotFoundException(
                                                                        "Atlas organization not found"));

                        if (resolvedAccountId != null
                                        && !resolvedAccountId.equals(
                                                        organization.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Organization does not belong to the specified account");
                        }

                        resolvedAccountId = organization.getAccountId();
                }

                // Validate account scope.

                if (resolvedAccountId != null
                                && !accountRepository.existsById(resolvedAccountId)) {

                        throw new AtlasResourceNotFoundException(

                                        "Atlas account",

                                        resolvedAccountId);
                }

                return statisticsService.getClusterSummary(

                                resolvedAccountId,

                                resolvedOrganizationId,

                                projectId,

                                null);
        }

        // ==================================================
        // INDIVIDUAL CLUSTER SUMMARY
        // ==================================================

        public AtlasClusterSummaryResponse getClusterSummary(
                        UUID clusterId) {

                AtlasClusterEntity cluster = clusterRepository.findById(clusterId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas cluster",

                                                                clusterId));

                return statisticsService.getClusterSummary(

                                cluster.getAccountId(),

                                cluster.getOrganizationId(),

                                cluster.getProjectId(),

                                cluster.getId());
        }

        // ==================================================
        // BUILD REUSABLE SUMMARY
        // ==================================================

        private AtlasClusterSummaryResponse buildSummary(

                        UUID accountId,
                        UUID organizationId,
                        UUID projectId,
                        UUID clusterId) {

                Specification<AtlasClusterEntity> scope = AtlasClusterSpecification.scope(

                                accountId,
                                organizationId,
                                projectId,
                                clusterId);

                long totalClusters = clusterRepository.count(scope);

                // Deployment types

                long freeClusters = count(scope, "deploymentType", AtlasDeploymentType.FREE);

                long flexClusters = count(scope, "deploymentType", AtlasDeploymentType.FLEX);

                long dedicatedClusters = count(scope, "deploymentType", AtlasDeploymentType.DEDICATED);

                long unknownDeploymentClusters = count(scope, "deploymentType", AtlasDeploymentType.UNKNOWN);

                // Cloud providers

                long awsClusters = count(scope, "providerName", "AWS");

                long gcpClusters = count(scope, "providerName", "GCP");

                long azureClusters = count(scope, "providerName", "AZURE");

                long otherProviderClusters = clusterRepository.count(

                                scope.and(

                                                (root, query, cb) -> cb.or(

                                                                cb.isNull(root.get("providerName")),

                                                                cb.not(
                                                                                root.get("providerName")
                                                                                                .in("AWS", "GCP",
                                                                                                                "AZURE")))));

                // Resource status

                long activeClusters = count(scope, "resourceStatus", AtlasResourceStatus.ACTIVE);

                long unavailableClusters = count(scope, "resourceStatus", AtlasResourceStatus.UNAVAILABLE);

                long unknownResourceClusters = count(scope, "resourceStatus", AtlasResourceStatus.UNKNOWN);

                // Atlas state

                long idleClusters = count(scope, "stateName", "IDLE");

                long creatingClusters = count(scope, "stateName", "CREATING");

                long updatingClusters = count(scope, "stateName", "UPDATING");

                long deletingClusters = count(scope, "stateName", "DELETING");

                // Paused status

                long pausedClusters = count(scope, "paused", true);

                long unpausedClusters = count(scope, "paused", false);

                long unknownPausedClusters = count(scope, "paused", null);

                // Backup status

                long backupEnabledClusters = count(scope, "backupEnabled", true);

                long backupDisabledClusters = count(scope, "backupEnabled", false);

                long unknownBackupClusters = count(scope, "backupEnabled", null);

                // Synchronization status

                long pendingClusters = count(scope, "syncStatus", AtlasSyncStatus.PENDING);

                long syncingClusters = count(scope, "syncStatus", AtlasSyncStatus.SYNCING);

                long syncedClusters = count(scope, "syncStatus", AtlasSyncStatus.SUCCESS);

                long partiallySyncedClusters = count(scope, "syncStatus", AtlasSyncStatus.PARTIAL_SUCCESS);

                long failedClusters = count(scope, "syncStatus", AtlasSyncStatus.FAILED);

                // Saved connection profiles

                long totalConnections = countConnections(

                                accountId,
                                organizationId,
                                projectId,
                                clusterId);

                return new AtlasClusterSummaryResponse(

                                accountId,
                                organizationId,
                                projectId,
                                clusterId,

                                totalClusters,

                                freeClusters,
                                flexClusters,
                                dedicatedClusters,
                                unknownDeploymentClusters,

                                awsClusters,
                                gcpClusters,
                                azureClusters,
                                otherProviderClusters,

                                activeClusters,
                                unavailableClusters,
                                unknownResourceClusters,

                                idleClusters,
                                creatingClusters,
                                updatingClusters,
                                deletingClusters,
                                pausedClusters,
                                unpausedClusters,
                                unknownPausedClusters,

                                backupEnabledClusters,
                                backupDisabledClusters,
                                unknownBackupClusters,

                                pendingClusters,
                                syncingClusters,
                                syncedClusters,
                                partiallySyncedClusters,
                                failedClusters,

                                totalConnections);
        }

        // ==================================================
        // REUSABLE SPECIFICATION COUNT
        // ==================================================

        private long count(

                        Specification<AtlasClusterEntity> scope,

                        String field,

                        Object value) {

                return clusterRepository.count(

                                scope.and(

                                                AtlasClusterSpecification.equalTo(
                                                                field,
                                                                value)));
        }

        // ==================================================
        // COUNT CONNECTION PROFILES
        // ==================================================

        private long countConnections(

                        UUID accountId,
                        UUID organizationId,
                        UUID projectId,
                        UUID clusterId) {

                if (clusterId != null) {

                        return connectionRepository.countByClusterId(
                                        clusterId);
                }

                if (projectId != null) {

                        return connectionRepository.countByProjectId(
                                        projectId);
                }

                if (organizationId != null) {

                        return connectionRepository.countByOrganizationId(
                                        organizationId);
                }

                if (accountId != null) {

                        return connectionRepository.countByAccountId(
                                        accountId);
                }

                return connectionRepository.count();
        }

        // ==================================================
        // RESOLVE AND VALIDATE PARENT SCOPE
        // ==================================================

        private ClusterScope resolveScope(

                        UUID accountId,
                        UUID organizationId,
                        UUID projectId) {

                UUID resolvedAccountId = accountId;

                UUID resolvedOrganizationId = organizationId;

                // Resolve project parents.

                if (projectId != null) {

                        AtlasProjectEntity project = requireProject(projectId);

                        if (resolvedAccountId != null

                                        && !resolvedAccountId.equals(
                                                        project.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Project does not belong to the selected account");
                        }

                        if (resolvedOrganizationId != null

                                        && !resolvedOrganizationId.equals(
                                                        project.getOrganizationId())) {

                                throw new AtlasValidationException(
                                                "Project does not belong to the selected organization");
                        }

                        resolvedAccountId = project.getAccountId();

                        resolvedOrganizationId = project.getOrganizationId();
                }

                // Resolve organization parent.

                if (resolvedOrganizationId != null) {

                        AtlasOrganizationEntity organization = requireOrganization(
                                        resolvedOrganizationId);

                        if (resolvedAccountId != null

                                        && !resolvedAccountId.equals(
                                                        organization.getAccountId())) {

                                throw new AtlasValidationException(
                                                "Organization does not belong to the selected account");
                        }

                        resolvedAccountId = organization.getAccountId();
                }

                // Validate account.

                if (resolvedAccountId != null) {

                        requireAccount(resolvedAccountId);
                }

                return new ClusterScope(

                                resolvedAccountId,

                                resolvedOrganizationId,

                                projectId);
        }

        // ==================================================
        // REQUIRE CLUSTER
        // ==================================================

        private AtlasClusterEntity requireCluster(UUID clusterId) {

                return clusterRepository.findById(clusterId)

                                .orElseThrow(

                                                () -> new AtlasResourceNotFoundException(

                                                                "Atlas cluster",

                                                                clusterId));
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

        // ==================================================
        // INTERNAL PARENT SCOPE
        // ==================================================

        private record ClusterScope(

                        UUID accountId,

                        UUID organizationId,

                        UUID projectId

        ) {
        }
}