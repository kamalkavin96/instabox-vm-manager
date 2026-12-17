package com.kamalkavin96.backend.mongodb.atlas.connection.repository;

import com.kamalkavin96.backend.mongodb.atlas.connection.entity.AtlasClusterConnectionEntity;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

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
public interface AtlasClusterConnectionRepository extends

        JpaRepository<AtlasClusterConnectionEntity, UUID>,

        JpaSpecificationExecutor<AtlasClusterConnectionEntity> {

    // Connection Lookup

    Optional<AtlasClusterConnectionEntity> findByIdAndClusterId(
            UUID id,
            UUID clusterId);

    Optional<AtlasClusterConnectionEntity> findByIdAndAccountId(
            UUID id,
            UUID accountId);

    Optional<AtlasClusterConnectionEntity> findByClusterIdAndConnectionName(
            UUID clusterId,
            String connectionName);

    // Duplicate Validation

    boolean existsByClusterIdAndConnectionName(
            UUID clusterId,
            String connectionName);

    boolean existsByClusterIdAndConnectionNameAndIdNot(
            UUID clusterId,
            String connectionName,
            UUID id);

    // Account Scoped Queries

    List<AtlasClusterConnectionEntity> findAllByAccountId(
            UUID accountId);

    Page<AtlasClusterConnectionEntity> findAllByAccountId(
            UUID accountId,
            Pageable pageable);

    // Organization Scoped Queries

    List<AtlasClusterConnectionEntity> findAllByOrganizationId(
            UUID organizationId);

    Page<AtlasClusterConnectionEntity> findAllByOrganizationId(
            UUID organizationId,
            Pageable pageable);

    // Project Scoped Queries

    List<AtlasClusterConnectionEntity> findAllByProjectId(
            UUID projectId);

    Page<AtlasClusterConnectionEntity> findAllByProjectId(
            UUID projectId,
            Pageable pageable);

    // Cluster Scoped Queries

    List<AtlasClusterConnectionEntity> findAllByClusterId(
            UUID clusterId);

    Page<AtlasClusterConnectionEntity> findAllByClusterId(
            UUID clusterId,
            Pageable pageable);

    List<AtlasClusterConnectionEntity> findAllByClusterIdOrderByDefaultConnectionDescConnectionNameAsc(
            UUID clusterId);

    // Default Connection

    Optional<AtlasClusterConnectionEntity> findByClusterIdAndDefaultConnectionTrue(
            UUID clusterId);

    boolean existsByClusterIdAndDefaultConnectionTrue(
            UUID clusterId);

    // Connection Status

    long countByConnectionStatus(
            AtlasConnectionStatus connectionStatus);

    long countByClusterIdAndConnectionStatus(
            UUID clusterId,
            AtlasConnectionStatus connectionStatus);

    // Connection Type

    long countByConnectionType(
            AtlasConnectionType connectionType);

    long countByClusterIdAndConnectionType(
            UUID clusterId,
            AtlasConnectionType connectionType);

    // Authentication Type

    long countByAuthType(
            AtlasDatabaseAuthType authType);

    // Parent Resource Statistics

    long countByAccountId(
            UUID accountId);

    long countByOrganizationId(
            UUID organizationId);

    long countByProjectId(
            UUID projectId);

    long countByClusterId(
            UUID clusterId);

    // Clear Existing Default Connection

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE AtlasClusterConnectionEntity connection
            SET connection.defaultConnection = false,
                connection.updatedAt = CURRENT_TIMESTAMP
            WHERE connection.clusterId = :clusterId
              AND connection.defaultConnection = true
            """)
    int clearDefaultConnection(
            @Param("clusterId") UUID clusterId);

    // Account Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasClusterConnectionEntity connection
            WHERE connection.accountId = :accountId
            """)
    int deleteAllByAccountId(
            @Param("accountId") UUID accountId);

    // Organization Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasClusterConnectionEntity connection
            WHERE connection.organizationId = :organizationId
            """)
    int deleteAllByOrganizationId(
            @Param("organizationId") UUID organizationId);

    // Project Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasClusterConnectionEntity connection
            WHERE connection.projectId = :projectId
            """)
    int deleteAllByProjectId(
            @Param("projectId") UUID projectId);

    // Cluster Cascade Deletion

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM AtlasClusterConnectionEntity connection
            WHERE connection.clusterId = :clusterId
            """)
    int deleteAllByClusterId(
            @Param("clusterId") UUID clusterId);
}