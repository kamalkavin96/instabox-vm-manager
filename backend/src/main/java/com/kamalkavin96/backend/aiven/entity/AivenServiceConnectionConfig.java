package com.kamalkavin96.backend.aiven.entity;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonIgnore;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import tools.jackson.databind.JsonNode;

@MappedSuperclass
@Getter
@Setter
@NoArgsConstructor
public abstract class AivenServiceConnectionConfig
        extends AivenBaseEntity {

    // Identification

    @Column(name = "organization_id", nullable = false)
    private String organizationId;

    @Column(name = "project_id", nullable = false)
    private String projectId;

    @Column(name = "service_name", nullable = false)
    private String serviceName;

    // Service information

    private String serviceType;

    private String serviceVersion;

    private String state;

    private String plan;

    private String cloudName;

    // Connection

    private String host;

    private Integer port;

    private String username;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedPassword;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedServiceUri;

    // SSL / TLS

    private Boolean sslEnabled;

    private String sslMode;

    @Column(columnDefinition = "TEXT")
    private String caCertificate;

    @Column(columnDefinition = "TEXT")
    private String clientCertificate;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedClientPrivateKey;

    private Instant certificateExpiresAt;

    // Connection information

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedConnectionInfo;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedServiceUriParams;

    // Service users and credentials

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedUsers;

    // Dynamic configuration — sanitized JSON only

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode userConfig;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode metadata;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode features;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode components;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode ipFilter;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode nodeStates;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode backups;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode maintenance;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode serviceIntegrations;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode serviceNotifications;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode serverGroup;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode groupList;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode techEmails;

    // Complete provider response — encrypted

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedRawServiceDetails;

    // Aiven timestamps

    private Instant createTime;

    private Instant updateTime;

    private Instant firstUseTime;

    // Synchronization

    private Instant syncedAt;
}