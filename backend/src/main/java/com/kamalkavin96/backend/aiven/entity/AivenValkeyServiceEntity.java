package com.kamalkavin96.backend.aiven.entity;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@Entity
@Table(name = "aiven_valkey_services", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_valkey_service", columnNames = { "project_id", "service_name" })
}, indexes = {
        @Index(name = "idx_aiven_valkey_org", columnList = "organization_id")
})
@Getter
@Setter
@NoArgsConstructor
public class AivenValkeyServiceEntity
        extends AivenServiceConnectionConfig {

    // Metadata

    private String valkeyVersion;

    // Connection configuration

    private Integer databaseIndex;

    private Integer databaseCount;

    private Integer connectionTimeout;

    private Integer commandTimeout;

    private String replicaHost;

    private Integer replicaPort;

    private String sentinelHost;

    private Integer sentinelPort;

    private String sentinelMasterName;

    // Features

    private Boolean aclEnabled;

    private Boolean letsencryptEnabled;

    private Boolean clusterEnabled;

    // Memory configuration

    private Long maxmemory;

    private String maxmemoryPolicy;

    private Integer lfuDecayTime;

    private Integer lfuLogFactor;

    // Server configuration

    private String notifyKeyspaceEvents;

    private Integer timeout;

    private Integer ioThreads;

    private Integer maxClients;

    private Integer tcpKeepalive;

    // Persistence configuration

    private Boolean appendOnly;

    private String appendFsync;

    private Boolean persistenceEnabled;

    // Backup configuration

    private Integer backupHour;

    private Integer backupMinute;

    private Integer backupIntervalHours;

    private Integer backupRetentionDays;

    // Enabled modules

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode modulesEnabled;

    // ACL configuration — sanitized

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode aclDatabases;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode aclRules;

    // Cluster configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode clusterNodes;

    // Valkey configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode valkeyConfig;
}