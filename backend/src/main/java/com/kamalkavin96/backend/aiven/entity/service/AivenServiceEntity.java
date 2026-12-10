package com.kamalkavin96.backend.aiven.entity.service;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "aiven_services", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_project_service", columnNames = {
                "project_id",
                "service_name"
        })
}, indexes = {
        @Index(name = "idx_aiven_service_type", columnList = "service_type"),
        @Index(name = "idx_aiven_service_state", columnList = "state"),
        @Index(name = "idx_aiven_service_plan", columnList = "plan"),
        @Index(name = "idx_aiven_service_cloud", columnList = "cloud_name"),
        @Index(name = "idx_aiven_service_name", columnList = "service_name")
})
public class AivenServiceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenProjectEntity project;

    @Column(name = "service_name", nullable = false, length = 100)
    private String serviceName;

    @Column(name = "service_type", nullable = false, length = 64)
    private String serviceType;

    @Column(length = 64)
    private String serviceVersion;

    @Column(length = 128)
    private String plan;

    @Column(name = "cloud_name", length = 256)
    private String cloudName;

    @Column(length = 512)
    private String cloudDescription;

    @Column(length = 64)
    private String state;

    private Integer nodeCount;

    private Integer nodeCpuCount;

    private Long nodeMemoryMb;

    private Long diskSpaceMb;

    private Boolean terminationProtection;

    @Column(length = 100)
    private String projectVpcId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode maintenance;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode tags;

    private Instant serviceCreatedAt;

    private Instant serviceUpdatedAt;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(nullable = false)
    private boolean detailsFetched = false;

    private Instant detailsSyncedAt;

    private Instant syncedAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private Long version;

    @PrePersist
    protected void onCreate() {

        Instant now = Instant.now();

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {

        updatedAt = Instant.now();
    }
}