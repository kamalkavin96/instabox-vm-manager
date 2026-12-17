package com.kamalkavin96.backend.mongodb.atlas.organization.entity;

import com.kamalkavin96.backend.mongodb.atlas.common.entity.AtlasBaseEntity;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasResourceStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "atlas_organizations",

        uniqueConstraints = {

                @UniqueConstraint(name = "uk_atlas_org_account_org", columnNames = {
                        "account_id",
                        "organization_id"
                })
        },

        indexes = {

                @Index(name = "idx_atlas_org_account_id", columnList = "account_id"),

                @Index(name = "idx_atlas_org_external_id", columnList = "organization_id"),

                @Index(name = "idx_atlas_org_name", columnList = "organization_name"),

                @Index(name = "idx_atlas_org_resource_status", columnList = "resource_status"),

                @Index(name = "idx_atlas_org_sync_status", columnList = "sync_status")
        })
public class AtlasOrganizationEntity extends AtlasBaseEntity {

    // Parent Account

    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    // Atlas Organization Information

    @Column(name = "organization_id", nullable = false, length = 100)
    private String organizationId;

    @Column(name = "organization_name", nullable = false, length = 255)
    private String organizationName;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Additional Atlas Metadata

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    // Resource Status

    @Enumerated(EnumType.STRING)
    @Column(name = "resource_status", nullable = false, length = 30)
    private AtlasResourceStatus resourceStatus = AtlasResourceStatus.UNKNOWN;

    // Synchronization

    @Enumerated(EnumType.STRING)
    @Column(name = "sync_status", nullable = false, length = 30)
    private AtlasSyncStatus syncStatus = AtlasSyncStatus.PENDING;

    @Column(name = "sync_error", columnDefinition = "TEXT")
    private String syncError;

    @Column(name = "synced_at")
    private Instant syncedAt;
}