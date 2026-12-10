package com.kamalkavin96.backend.aiven.entity.project;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
        name = "aiven_projects",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_org_project",
                        columnNames = {
                                "organization_id",
                                "project_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_aiven_project_id",
                        columnList = "project_id"
                ),
                @Index(
                        name = "idx_aiven_project_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_aiven_project_billing",
                        columnList = "billing_group_id"
                ),
                @Index(
                        name = "idx_aiven_project_parent",
                        columnList = "parent_id"
                )
        }
)
public class AivenProjectEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false, length = 100)
    private String projectId;

    @Column(name = "organization_id", nullable = false, length = 100)
    private String organizationId;

    @Column(name = "account_id", length = 100)
    private String accountId;

    @Column(name = "parent_id", length = 100)
    private String parentId;

    @Column(name = "billing_group_id", length = 100)
    private String billingGroupId;

    private Integer basePort;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode features;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode techEmails;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode endOfLifeExtension;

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