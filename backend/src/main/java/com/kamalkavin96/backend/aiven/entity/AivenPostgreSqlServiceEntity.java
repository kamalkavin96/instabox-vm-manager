package com.kamalkavin96.backend.aiven.entity;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@Entity
@Table(
    name = "aiven_postgresql_services",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_aiven_pg_service",
            columnNames = {"project_id", "service_name"}
        )
    },
    indexes = {
        @Index(
            name = "idx_aiven_pg_org",
            columnList = "organization_id"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AivenPostgreSqlServiceEntity
        extends AivenServiceConnectionConfig {

    // Connection configuration

    private String databaseName;

    @Column(columnDefinition = "TEXT")
    private String jdbcUrl;

    private String readReplicaHost;

    private Integer readReplicaPort;

    private String replicaHost;

    private Integer replicaPort;

    // Metadata

    private String pgVersion;

    private Integer maxConnections;

    private Boolean writeBlockThresholdExceeded;

    // Features

    private Boolean replicationAllowed;

    private Boolean pgbouncerEnabled;

    private Boolean pgbouncerPinnedPools;

    private Boolean pgbouncerUnpinnedPools;

    private Boolean haReplicaDnsEnabled;

    private Boolean pgStatMonitorEnabled;

    // PgBouncer

    private String pgbouncerHost;

    private Integer pgbouncerPort;

    // PostgreSQL configuration

    private String passwordEncryption;

    private Integer ioWorkers;

    private String ioMethod;

    private Integer ioMaxConcurrency;

    private Integer ioCombineLimit;

    private Integer ioMaxCombineLimit;

    private Integer maxFailoverReplicationTimeLag;

    // Backup configuration

    private Integer backupHour;

    private Integer backupMinute;

    private Integer backupIntervalHours;

    private Integer backupRetentionDays;

    // Databases

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode databases;

    // Connection pools — sanitized

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode connectionPools;

    // PostgreSQL extensions

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode extensions;

    // PostgreSQL configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode pgConfig;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode pgLookoutConfig;
}