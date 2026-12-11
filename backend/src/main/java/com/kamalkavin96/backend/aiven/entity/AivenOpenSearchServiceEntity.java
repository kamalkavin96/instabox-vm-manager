package com.kamalkavin96.backend.aiven.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@Entity
@Table(name = "aiven_opensearch_services", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_opensearch_service", columnNames = { "project_id", "service_name" })
}, indexes = {
        @Index(name = "idx_aiven_opensearch_org", columnList = "organization_id")
})
@Getter
@Setter
@NoArgsConstructor
public class AivenOpenSearchServiceEntity
        extends AivenServiceConnectionConfig {

    // Metadata

    private String opensearchVersion;

    // REST API connection

    private String protocol;

    @Column(columnDefinition = "TEXT")
    private String apiUrl;

    // OpenSearch Dashboards

    private String dashboardsHost;

    private Integer dashboardsPort;

    @Column(columnDefinition = "TEXT")
    private String dashboardsUrl;

    private String dashboardsUsername;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedDashboardsPassword;

    // Features

    private Boolean indexPatternsEnabled;

    private Boolean letsencryptEnabled;

    // Configuration

    private Integer maxIndexCount;

    private Integer clusterMaxShardsPerNode;

    private String customDomain;

    private Boolean automaticIndexCreationEnabled;

    private Integer numberOfShards;

    private Integer numberOfReplicas;

    private Integer httpMaxContentLength;

    private Integer searchMaxBuckets;

    // Backup configuration

    private Integer backupHour;

    private Integer backupMinute;

    private Integer backupIntervalHours;

    private Integer backupRetentionDays;

    // Index information

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode indexes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode indexPatterns;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode indexTemplates;

    // Security configuration — sanitized

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode roles;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode roleMappings;

    // OpenSearch configuration

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode opensearchConfig;
}