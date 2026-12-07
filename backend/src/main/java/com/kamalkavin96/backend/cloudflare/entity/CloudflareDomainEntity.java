package com.kamalkavin96.backend.cloudflare.entity;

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
        name = "cloudflare_domains",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_cf_domain_account_name",
                        columnNames = {
                                "account_id",
                                "domain_name"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_cf_domain_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_cf_domain_expiry",
                        columnList = "domain_expires_at"
                )
        }
)
public class CloudflareDomainEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "domain_name", nullable = false)
    private String domainName;

    private String status;

    @Column(name = "auto_renew")
    private Boolean autoRenew;

    private Boolean locked;

    @Column(name = "privacy_mode")
    private String privacyMode;

    @Column(name = "domain_created_at")
    private OffsetDateTime domainCreatedAt;

    @Column(name = "domain_expires_at")
    private OffsetDateTime domainExpiresAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "domain_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> domainDetails;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}