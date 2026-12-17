package com.kamalkavin96.backend.mongodb.atlas.cluster.repository;

import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import org.springframework.data.repository.query.Param;

import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AtlasClusterRepository extends

                JpaRepository<AtlasClusterEntity, UUID>,

                JpaSpecificationExecutor<AtlasClusterEntity> {

        // Cluster Lookup

        Optional<AtlasClusterEntity> findByAccountIdAndProjectIdAndClusterName(
                        UUID accountId,
                        UUID projectId,
                        String clusterName);

        Optional<AtlasClusterEntity> findByIdAndAccountId(
                        UUID id,
                        UUID accountId);

        Optional<AtlasClusterEntity> findByIdAndOrganizationId(
                        UUID id,
                        UUID organizationId);

        Optional<AtlasClusterEntity> findByIdAndProjectId(
                        UUID id,
                        UUID projectId);

        // Duplicate Validation

        boolean existsByAccountIdAndProjectIdAndClusterName(
                        UUID accountId,
                        UUID projectId,
                        String clusterName);

        // Account Scoped Queries

        List<AtlasClusterEntity> findAllByAccountId(
                        UUID accountId);

        Page<AtlasClusterEntity> findAllByAccountId(
                        UUID accountId,
                        Pageable pageable);

        // Organization Scoped Queries

        List<AtlasClusterEntity> findAllByOrganizationId(
                        UUID organizationId);

        Page<AtlasClusterEntity> findAllByOrganizationId(
                        UUID organizationId,
                        Pageable pageable);

        // Project Scoped Queries

        List<AtlasClusterEntity> findAllByProjectId(
                        UUID projectId);

        Page<AtlasClusterEntity> findAllByProjectId(
                        UUID projectId,
                        Pageable pageable);

        // Resource Status

        long countByResourceStatus(
                        AtlasResourceStatus resourceStatus);

        long countByAccountIdAndResourceStatus(
                        UUID accountId,
                        AtlasResourceStatus resourceStatus);

        long countByOrganizationIdAndResourceStatus(
                        UUID organizationId,
                        AtlasResourceStatus resourceStatus);

        long countByProjectIdAndResourceStatus(
                        UUID projectId,
                        AtlasResourceStatus resourceStatus);

        // Synchronization Status

        long countBySyncStatus(
                        AtlasSyncStatus syncStatus);

        long countByAccountIdAndSyncStatus(
                        UUID accountId,
                        AtlasSyncStatus syncStatus);

        long countByOrganizationIdAndSyncStatus(
                        UUID organizationId,
                        AtlasSyncStatus syncStatus);

        long countByProjectIdAndSyncStatus(
                        UUID projectId,
                        AtlasSyncStatus syncStatus);

        // Cluster Lifecycle Statistics

        long countByStateName(
                        String stateName);

        long countByPausedTrue();

        long countByPausedFalse();

        long countByPausedIsNull();

        long countByBackupEnabledTrue();

        long countByBackupEnabledFalse();

        // Infrastructure Statistics

        long countByProviderName(
                        String providerName);

        long countByInstanceSize(
                        String instanceSize);

        long countByClusterType(
                        String clusterType);

        // Parent Resource Statistics

        long countByAccountId(
                        UUID accountId);

        long countByOrganizationId(
                        UUID organizationId);

        long countByProjectId(
                        UUID projectId);

        // Account Cascade Deletion

        @Modifying(flushAutomatically = true, clearAutomatically = true)
        @Query("""
                        DELETE FROM AtlasClusterEntity cluster
                        WHERE cluster.accountId = :accountId
                        """)
        int deleteAllByAccountId(
                        @Param("accountId") UUID accountId);

        // Organization Cascade Deletion

        @Modifying(flushAutomatically = true, clearAutomatically = true)
        @Query("""
                        DELETE FROM AtlasClusterEntity cluster
                        WHERE cluster.organizationId = :organizationId
                        """)
        int deleteAllByOrganizationId(
                        @Param("organizationId") UUID organizationId);

        // Project Cascade Deletion

        @Modifying(flushAutomatically = true, clearAutomatically = true)
        @Query("""
                        DELETE FROM AtlasClusterEntity cluster
                        WHERE cluster.projectId = :projectId
                        """)
        int deleteAllByProjectId(
                        @Param("projectId") UUID projectId);

        // Deployment Type Counts

        long countByDeploymentType(
                        AtlasDeploymentType deploymentType);

        long countByAccountIdAndDeploymentType(

                        UUID accountId,

                        AtlasDeploymentType deploymentType);

        long countByOrganizationIdAndDeploymentType(

                        UUID organizationId,

                        AtlasDeploymentType deploymentType);

        long countByProjectIdAndDeploymentType(

                        UUID projectId,

                        AtlasDeploymentType deploymentType);
}