package com.kamalkavin96.backend.mongodb.atlas.account.entity;

import com.kamalkavin96.backend.mongodb.atlas.common.entity.AtlasBaseEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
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

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "atlas_accounts",

        uniqueConstraints = {

                @UniqueConstraint(name = "uk_atlas_accounts_public_key", columnNames = "public_key"),

                @UniqueConstraint(name = "uk_atlas_accounts_client_id", columnNames = "client_id")
        },

        indexes = {

                @Index(name = "idx_atlas_accounts_name", columnList = "account_name"),

                @Index(name = "idx_atlas_accounts_status", columnList = "status"),

                @Index(name = "idx_atlas_accounts_sync_status", columnList = "sync_status")
        })
public class AtlasAccountEntity extends AtlasBaseEntity {

    // Account Information

    @Column(name = "account_name", nullable = false, length = 150)
    private String accountName;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Authentication

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_type", nullable = false, length = 30)
    private AtlasAuthType authType;

    // API Key Authentication

    @Column(name = "public_key", length = 255)
    private String publicKey;

    @Column(name = "private_key", columnDefinition = "TEXT")
    private String privateKey;

    // Service Account Authentication

    @Column(name = "client_id", length = 255)
    private String clientId;

    @Column(name = "client_secret", columnDefinition = "TEXT")
    private String clientSecret;

    // Account Status

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private AtlasAccountStatus status = AtlasAccountStatus.PENDING;

    // Synchronization

    @Enumerated(EnumType.STRING)
    @Column(name = "sync_status", nullable = false, length = 30)
    private AtlasSyncStatus syncStatus = AtlasSyncStatus.PENDING;

    @Column(name = "sync_error", columnDefinition = "TEXT")
    private String syncError;

    @Column(name = "synced_at")
    private Instant syncedAt;

    // Account Management

    @Column(name = "enabled", nullable = false)
    private boolean enabled = true;

    @Column(name = "last_validated_at")
    private Instant lastValidatedAt;
}