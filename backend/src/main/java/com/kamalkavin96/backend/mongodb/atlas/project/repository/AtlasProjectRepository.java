package com.kamalkavin96.backend.mongodb.atlas.project.repository;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;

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
public interface AtlasProjectRepository extends

        JpaRepository<AtlasProjectEntity, UUID>,

        JpaSpecificationExecutor<AtlasProjectEntity> {

    // Project Lookup

    Optional<AtlasProjectEntity> findByAccountIdAndProjectId(
            UUID accountId,
            String projectId);

    Optional<AtlasProjectEntity> findByIdAndAccountId(
            UUID id,
            UUID accountId);

    Optional<AtlasProjectEntity> findByIdAndOrganizationId(
            UUID id,
            UUID organizationId);

    // Duplicate Validation

    boolean existsByAccountIdAndProjectId(
            UUID accountId,
            String projectId);

    // Account Scoped Queries

    List<AtlasProjectEntity> findAllByAccountId(
            UUID accountId);

    Page<AtlasProjectEntity> findAllByAccountId(
            UUID accountId,
            Pageable pageable);

    // Organization Scoped Queries

    List<AtlasProjectEntity> findAllByOrganizationId(
            UUID organizationId);

    Page<AtlasProjectEntity> findAllByOrganizationId(
            UUID organizationId,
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

    // Synchronization Status

    long countBySyncStatus(
            AtlasSyncStatus syncStatus);

    long countByAccountIdAndSyncStatus(
            UUID accountId,
            AtlasSyncStatus syncStatus);

    long countByOrganizationIdAndSyncStatus(
            UUID organizationId,
            AtlasSyncStatus syncStatus);

    // Statistics

    long countByAccountId(
            UUID accountId);

    long countByOrganizationId(
            UUID organizationId);

    // Account Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasProjectEntity project
            WHERE project.accountId = :accountId
            """)
    int deleteAllByAccountId(
            @Param("accountId") UUID accountId);

    // Organization Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasProjectEntity project
            WHERE project.organizationId = :organizationId
            """)
    int deleteAllByOrganizationId(
            @Param("organizationId") UUID organizationId);
}