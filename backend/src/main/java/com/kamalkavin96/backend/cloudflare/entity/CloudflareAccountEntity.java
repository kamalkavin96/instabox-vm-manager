package com.kamalkavin96.backend.cloudflare.entity;

import java.time.OffsetDateTime;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "cloudflare_accounts")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class CloudflareAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "account_id",
            nullable = false,
            unique = true
    )
    private String accountId;

    @Column(name = "name")
    private String name;

    @Column(name = "type")
    private String type;

    // --------------------------------------------------
    // Account settings
    // --------------------------------------------------

    @Column(name = "enforce_two_factor")
    private Boolean enforceTwoFactor;

    @Column(name = "api_access_enabled")
    private Boolean apiAccessEnabled;

    @Column(name = "use_account_custom_ns_by_default")
    private Boolean useAccountCustomNsByDefault;

    @Column(name = "default_nameservers")
    private String defaultNameservers;

    @Column(name = "access_approval_expiry")
    private String accessApprovalExpiry;

    @Column(name = "abuse_contact_email")
    private String abuseContactEmail;

    // --------------------------------------------------
    // Raw metadata
    // --------------------------------------------------

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "managed_by",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> managedBy;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "account_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> accountDetails;

    // --------------------------------------------------
    // API credentials
    // --------------------------------------------------

    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @Column(
            name = "api_token",
            nullable = false,
            length = 2048
    )
    private String apiToken;

    // --------------------------------------------------
    // Timestamps
    // --------------------------------------------------

    @Column(name = "account_created_at")
    private OffsetDateTime accountCreatedAt;

    @Column(
            name = "registered_at",
            nullable = false,
            updatable = false
    )
    private OffsetDateTime registeredAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}