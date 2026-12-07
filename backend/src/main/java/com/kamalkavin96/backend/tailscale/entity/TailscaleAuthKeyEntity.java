package com.kamalkavin96.backend.tailscale.entity;

import java.time.OffsetDateTime;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
    name = "tailscale_auth_keys",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_tailscale_account_auth_key",
            columnNames = {"account_id", "key_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_tailscale_auth_key_account",
            columnList = "account_id"
        )
    }
)
public class TailscaleAuthKeyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "key_id", nullable = false)
    private String keyId;

    @Column(name = "key_description", columnDefinition = "text")
    private String description;

    @Column(name = "is_reusable")
    private Boolean reusable;

    @Column(name = "is_ephemeral")
    private Boolean ephemeral;

    @Column(name = "is_preauthorized")
    private Boolean preauthorized;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "device_tags", columnDefinition = "jsonb")
    private List<String> tags;

    @Column(name = "key_created_at")
    private OffsetDateTime keyCreatedAt;

    @Column(name = "expires_at")
    private OffsetDateTime expiresAt;

    @Column(name = "key_status", nullable = false)
    private String status;

    @Column(name = "revoked_at")
    private OffsetDateTime revokedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}