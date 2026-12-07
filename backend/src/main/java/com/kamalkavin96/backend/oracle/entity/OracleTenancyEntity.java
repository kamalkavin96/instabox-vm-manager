package com.kamalkavin96.backend.oracle.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(
        name = "oracle_tenancies",
        uniqueConstraints = {

                @UniqueConstraint(
                        name = "uk_oracle_tenancy_id",
                        columnNames = "tenancy_id"
                )

        }
)
public class OracleTenancyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_name", nullable = false)
    private String accountName;

    @Column(
            name = "tenancy_id",
            nullable = false,
            length = 512,
            updatable = false
    )
    private String tenancyId;

    @Column(name = "tenancy_name")
    private String tenancyName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(
            name = "user_id",
            nullable = false,
            length = 512
    )
    private String userId;

    @Column(nullable = false)
    private String fingerprint;

    @Column(nullable = false)
    private String region;

    @Column(name = "home_region_key")
    private String homeRegionKey;

    @Column(name = "home_region_name")
    private String homeRegionName;

    @JsonIgnore
    @Column(
            name = "encrypted_private_key",
            nullable = false,
            columnDefinition = "TEXT"
    )
    private String encryptedPrivateKey;

    @JsonIgnore
    @Column(
            name = "encrypted_passphrase",
            columnDefinition = "TEXT"
    )
    private String encryptedPassphrase;

    @Column(
            name = "credentials_verified",
            nullable = false
    )
    private Boolean credentialsVerified;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "tenancy_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> tenancyDetails;

    @Column(name = "verified_at")
    private OffsetDateTime verifiedAt;

    @Column(
            name = "registered_at",
            nullable = false,
            updatable = false
    )
    private OffsetDateTime registeredAt;

    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;

    @Version
    private Long version;
}