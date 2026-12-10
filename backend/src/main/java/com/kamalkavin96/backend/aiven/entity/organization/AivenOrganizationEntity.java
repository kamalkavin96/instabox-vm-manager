package com.kamalkavin96.backend.aiven.entity.organization;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "aiven_organizations", indexes = {
        @Index(name = "idx_aiven_org_account", columnList = "account_id"),
        @Index(name = "idx_aiven_org_tier", columnList = "tier")
})
public class AivenOrganizationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String organizationId;

    @Column(nullable = false, length = 83)
    private String organizationName;

    @Column(name = "account_id", length = 100)
    private String accountId;

    @Column(length = 100)
    private String defaultGovernanceUserGroupId;

    @Column(length = 50)
    private String tier;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private boolean enabled = true;

    private Instant organizationCreatedAt;

    private Instant organizationUpdatedAt;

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