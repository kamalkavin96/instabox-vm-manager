package com.kamalkavin96.backend.mongodb.atlas.cluster.entity;

import com.kamalkavin96.backend.mongodb.atlas.common.entity.AtlasBaseEntity;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasDeploymentType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "atlas_clusters",

                uniqueConstraints = {

                                @UniqueConstraint(name = "uk_atlas_cluster_account_project_name", columnNames = {
                                                "account_id",
                                                "project_id",
                                                "cluster_name"
                                })
                },

                indexes = {

                                @Index(name = "idx_atlas_cluster_account_id", columnList = "account_id"),

                                @Index(name = "idx_atlas_cluster_org_id", columnList = "organization_id"),

                                @Index(name = "idx_atlas_cluster_project_id", columnList = "project_id"),

                                @Index(name = "idx_atlas_cluster_external_id", columnList = "cluster_id"),

                                @Index(name = "idx_atlas_cluster_name", columnList = "cluster_name"),

                                @Index(name = "idx_atlas_cluster_provider", columnList = "provider_name"),

                                @Index(name = "idx_atlas_cluster_state", columnList = "state_name"),

                                @Index(name = "idx_atlas_cluster_resource_status", columnList = "resource_status"),

                                @Index(name = "idx_atlas_cluster_sync_status", columnList = "sync_status"),
                                @Index(name = "idx_atlas_cluster_deployment_type", columnList = "deployment_type")
                })
public class AtlasClusterEntity extends AtlasBaseEntity {

        // Parent References

        @Column(name = "account_id", nullable = false)
        private UUID accountId;

        @Column(name = "organization_id", nullable = false)
        private UUID organizationId;

        @Column(name = "project_id", nullable = false)
        private UUID projectId;

        // Atlas Cluster Identification

        @Column(name = "cluster_id", length = 100)
        private String clusterId;

        @Column(name = "cluster_name", nullable = false, length = 255)
        private String clusterName;

        @Column(name = "cluster_type", length = 50)
        private String clusterType;

        @Enumerated(EnumType.STRING)
        @Column(name = "deployment_type", nullable = false, length = 30)
        private AtlasDeploymentType deploymentType = AtlasDeploymentType.UNKNOWN;

        // Infrastructure

        @Column(name = "provider_name", length = 50)
        private String providerName;

        @Column(name = "region_name", length = 100)
        private String regionName;

        @Column(name = "instance_size", length = 50)
        private String instanceSize;

        // MongoDB Configuration

        @Column(name = "mongo_db_version", length = 50)
        private String mongoDbVersion;

        @Column(name = "mongo_db_major_version", length = 20)
        private String mongoDbMajorVersion;

        // Cluster Lifecycle

        @Column(name = "state_name", length = 50)
        private String stateName;

        @Column(name = "paused")
        private Boolean paused;

        @Column(name = "termination_protection_enabled")
        private Boolean terminationProtectionEnabled;

        // Storage

        @Column(name = "disk_size_gb")
        private Double diskSizeGb;

        // Backup Configuration

        @Column(name = "backup_enabled")
        private Boolean backupEnabled;

        @Column(name = "pit_enabled")
        private Boolean pitEnabled;

        // Atlas Connection Endpoints
        // Only credential-free connection strings

        @Column(name = "standard_connection_string", columnDefinition = "TEXT")
        private String standardConnectionString;

        @Column(name = "srv_connection_string", columnDefinition = "TEXT")
        private String srvConnectionString;

        // Replication Configuration

        @JdbcTypeCode(SqlTypes.JSON)
        @Column(name = "replication_specs", columnDefinition = "jsonb")
        private List<Map<String, Object>> replicationSpecs;

        // Auto Scaling Configuration

        @JdbcTypeCode(SqlTypes.JSON)
        @Column(name = "auto_scaling", columnDefinition = "jsonb")
        private Map<String, Object> autoScaling;

        // Additional Atlas Metadata

        @JdbcTypeCode(SqlTypes.JSON)
        @Column(name = "metadata", columnDefinition = "jsonb")
        private Map<String, Object> metadata;

        // Atlas Creation Timestamp

        @Column(name = "atlas_created_at")
        private Instant atlasCreatedAt;

        // Resource Status

        @Enumerated(EnumType.STRING)
        @Column(name = "resource_status", nullable = false, length = 30)
        private AtlasResourceStatus resourceStatus = AtlasResourceStatus.UNKNOWN;

        // Synchronization

        @Enumerated(EnumType.STRING)
        @Column(name = "sync_status", nullable = false, length = 30)
        private AtlasSyncStatus syncStatus = AtlasSyncStatus.PENDING;

        @Column(name = "sync_error", columnDefinition = "TEXT")
        private String syncError;

        @Column(name = "synced_at")
        private Instant syncedAt;
}