package com.kamalkavin96.backend.aiven.entity;

import java.math.BigDecimal;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@Entity
@Table(
    name = "aiven_mysql_services",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_aiven_mysql_service",
            columnNames = {"project_id", "service_name"}
        )
    },
    indexes = {
        @Index(
            name = "idx_aiven_mysql_org",
            columnList = "organization_id"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AivenMySqlServiceEntity
        extends AivenServiceConnectionConfig {

    // Connection configuration

    private String databaseName;

    @Column(columnDefinition = "TEXT")
    private String jdbcUrl;

    private String mysqlXHost;

    private Integer mysqlXPort;

    private String replicaHost;

    private Integer replicaPort;

    // Metadata

    private String mysqlVersion;

    private Boolean writeBlockThresholdExceeded;

    // Features

    private Boolean backupRelocationAllowed;

    // MySQL configuration

    private Boolean slowQueryLog;

    private BigDecimal longQueryTime;

    private String logOutput;

    @Column(columnDefinition = "TEXT")
    private String sqlMode;

    private Boolean sqlRequirePrimaryKey;

    private Integer maxConnections;

    private Integer connectTimeout;

    private Integer waitTimeout;

    private Long maxAllowedPacket;

    private String characterSetServer;

    private String collationServer;

    private String defaultTimeZone;

    // Backup configuration

    private Integer backupHour;

    private Integer backupMinute;

    private Integer backupIntervalHours;

    private Integer backupRetentionDays;

    // Databases

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode databases;

    // MySQL configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode mysqlConfig;
}