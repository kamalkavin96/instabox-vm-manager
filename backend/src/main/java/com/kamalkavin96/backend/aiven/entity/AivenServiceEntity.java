package com.kamalkavin96.backend.aiven.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
    name = "aiven_services",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_aiven_service", columnNames = {"project_id", "service_name"})
    },
    indexes = {
        @Index(name = "idx_aiven_service_org", columnList = "organization_id"),
        @Index(name = "idx_aiven_service_type", columnList = "service_type"),
        @Index(name = "idx_aiven_service_state", columnList = "state")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AivenServiceEntity extends AivenBaseEntity {
    // Identification
    @Column(name = "organization_id", nullable = false)
    private String organizationId;

    @Column(name = "project_id", nullable = false)
    private String projectId;

    @Column(name = "service_name", nullable = false)
    private String serviceName;

    // Local metadata. Only the dedicated notes update may write this column.
    // Excluding it from ORM writes also protects notes during concurrent provider synchronization.
    @Column(name = "notes", columnDefinition = "TEXT", insertable = false, updatable = false)
    private String notes;

    @Column(name = "service_type", nullable = false)
    private String serviceType;

    @Column(columnDefinition = "TEXT")
    private String serviceTypeDescription;

    private String serviceVersion;
    // Service status
    private String state;
    private String plan;

    @Column(precision = 19, scale = 6)
    private BigDecimal planPriceUsd;

    private Boolean clusterPlan;
    private Boolean terminationProtection;
    // Cloud information
    private String cloudName;
    private String cloudDescription;
    private String cmkId;
    private String projectVpcId;
    // Resources
    private Integer nodeCount;
    private Integer nodeCpuCount;
    private Integer nodeMemoryMb;
    private Long diskSpaceMb;
    // Connection information
    private String host;
    private Integer port;
    // Common features
    private Boolean enhancedLogging;
    private Boolean httpProxyQueryParameters;
    private Boolean serviceIntegrationsEnabled;
    private Boolean kafkaConnectServiceIntegration;
    // Maintenance
    private String maintenanceDay;
    private String maintenanceTime;
    private Boolean maintenanceEnabled;
    // Aiven timestamps
    private Instant createTime;
    private Instant updateTime;
    private Instant firstUseTime;
    // Synchronization
    private Instant syncedAt;
}
