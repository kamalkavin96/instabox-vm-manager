package com.kamalkavin96.backend.aiven.entity.account;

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
        name = "aiven_accounts",
        indexes = {
                @Index(
                        name = "idx_aiven_account_organization",
                        columnList = "organization_id"
                ),
                @Index(
                        name = "idx_aiven_account_parent",
                        columnList = "parent_account_id"
                ),
                @Index(
                        name = "idx_aiven_account_root",
                        columnList = "root_account_id"
                )
        }
)
public class AivenAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String accountId;

    @Column(nullable = false, length = 83)
    private String accountName;

    @Column(name = "organization_id", length = 100)
    private String organizationId;

    @Column(name = "parent_account_id", length = 100)
    private String parentAccountId;

    @Column(name = "root_account_id", length = 100)
    private String rootAccountId;

    @Column(length = 100)
    private String tenantId;

    @Column(length = 100)
    private String accountOwnerTeamId;

    @Column(length = 100)
    private String primaryBillingGroupId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode features;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private boolean enabled = true;

    private Instant accountCreatedAt;

    private Instant accountUpdatedAt;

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