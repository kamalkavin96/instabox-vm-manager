package com.kamalkavin96.backend.mongodb.atlas.connection.entity;

import com.kamalkavin96.backend.mongodb.atlas.common.entity.AtlasBaseEntity;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasDatabaseAuthType;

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

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "atlas_cluster_connections",

        uniqueConstraints = {

                @UniqueConstraint(name = "uk_atlas_connection_cluster_name", columnNames = {
                        "cluster_id",
                        "connection_name"
                })
        },

        indexes = {

                @Index(name = "idx_atlas_connection_account_id", columnList = "account_id"),

                @Index(name = "idx_atlas_connection_org_id", columnList = "organization_id"),

                @Index(name = "idx_atlas_connection_project_id", columnList = "project_id"),

                @Index(name = "idx_atlas_connection_cluster_id", columnList = "cluster_id"),

                @Index(name = "idx_atlas_connection_status", columnList = "connection_status"),

                @Index(name = "idx_atlas_connection_cluster_default", columnList = "cluster_id, default_connection")
        })
public class AtlasClusterConnectionEntity extends AtlasBaseEntity {

    // Parent References

    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    @Column(name = "organization_id", nullable = false)
    private UUID organizationId;

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(name = "cluster_id", nullable = false)
    private UUID clusterId;

    // Connection Information

    @Column(name = "connection_name", nullable = false, length = 150)
    private String connectionName;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Connection Type

    @Enumerated(EnumType.STRING)
    @Column(name = "connection_type", nullable = false, length = 30)
    private AtlasConnectionType connectionType;

    // Authentication Type

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_type", nullable = false, length = 30)
    private AtlasDatabaseAuthType authType;

    // Custom MongoDB Connection URI
    // Must contain encrypted data

    @Column(name = "connection_string", columnDefinition = "TEXT")
    private String connectionString;

    // Database Credentials

    @Column(name = "username", length = 255)
    private String username;

    // Must contain encrypted data

    @Column(name = "password", columnDefinition = "TEXT")
    private String password;

    // Manual Host Configuration

    @Column(name = "host", length = 255)
    private String host;

    @Column(name = "port")
    private Integer port;

    // Database Configuration

    @Column(name = "database_name", length = 255)
    private String databaseName;

    @Column(name = "auth_database", length = 255)
    private String authDatabase;

    @Column(name = "replica_set", length = 255)
    private String replicaSet;

    // TLS Configuration

    @Column(name = "tls_enabled", nullable = false)
    private boolean tlsEnabled = true;

    // Default Connection

    @Column(name = "default_connection", nullable = false)
    private boolean defaultConnection = false;

    // Connection Status

    @Enumerated(EnumType.STRING)
    @Column(name = "connection_status", nullable = false, length = 30)
    private AtlasConnectionStatus connectionStatus = AtlasConnectionStatus.NOT_TESTED;

    @Column(name = "connection_error", columnDefinition = "TEXT")
    private String connectionError;

    @Column(name = "last_tested_at")
    private Instant lastTestedAt;
}