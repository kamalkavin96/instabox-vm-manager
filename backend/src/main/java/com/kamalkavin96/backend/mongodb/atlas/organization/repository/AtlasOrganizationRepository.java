package com.kamalkavin96.backend.mongodb.atlas.organization.repository;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.organization.entity.AtlasOrganizationEntity;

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
public interface AtlasOrganizationRepository extends

        JpaRepository<AtlasOrganizationEntity, UUID>,

        JpaSpecificationExecutor<AtlasOrganizationEntity> {

    // Organization Lookup

    Optional<AtlasOrganizationEntity> findByAccountIdAndOrganizationId(
            UUID accountId,
            String organizationId);

    Optional<AtlasOrganizationEntity> findByIdAndAccountId(
            UUID id,
            UUID accountId);

    // Duplicate Validation

    boolean existsByAccountIdAndOrganizationId(
            UUID accountId,
            String organizationId);

    // Account Scoped Queries

    List<AtlasOrganizationEntity> findAllByAccountId(
            UUID accountId);

    Page<AtlasOrganizationEntity> findAllByAccountId(
            UUID accountId,
            Pageable pageable);

    // Resource Status

    long countByResourceStatus(
            AtlasResourceStatus resourceStatus);

    long countByAccountIdAndResourceStatus(
            UUID accountId,
            AtlasResourceStatus resourceStatus);

    // Synchronization Status

    long countBySyncStatus(
            AtlasSyncStatus syncStatus);

    long countByAccountIdAndSyncStatus(
            UUID accountId,
            AtlasSyncStatus syncStatus);

    // Statistics

    long countByAccountId(
            UUID accountId);

    // Bulk Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasOrganizationEntity organization
            WHERE organization.accountId = :accountId
            """)
    int deleteAllByAccountId(
            @Param("accountId") UUID accountId);
}