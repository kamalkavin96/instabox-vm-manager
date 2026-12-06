package com.kamalkavin96.backend.cloudflare.entity;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "cloudflare_zones",

        uniqueConstraints = {

                @UniqueConstraint(
                        name = "uk_cf_account_zone",
                        columnNames = {
                                "account_id",
                                "zone_id"
                        }
                )
        },

        indexes = {

                @Index(
                        name = "idx_cf_zone_account",
                        columnList = "account_id"
                ),

                @Index(
                        name = "idx_cf_zone_status",
                        columnList = "status"
                ),

                @Index(
                        name = "idx_cf_zone_name",
                        columnList = "name"
                )
        }
)
@Data
@AllArgsConstructor
@NoArgsConstructor
public class CloudflareZoneEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "account_name")
    private String accountName;

    @Column(name = "zone_id", nullable = false)
    private String zoneId;

    @Column(name = "name", nullable = false, length = 253)
    private String name;

    @Column(name = "status")
    private String status;

    @Column(name = "type")
    private String type;

    @Column(name = "paused")
    private Boolean paused;

    @Column(name = "development_mode")
    private Long developmentMode;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "name_servers",
            columnDefinition = "jsonb"
    )
    private List<String> nameServers;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "original_name_servers",
            columnDefinition = "jsonb"
    )
    private List<String> originalNameServers;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "vanity_name_servers",
            columnDefinition = "jsonb"
    )
    private List<String> vanityNameServers;

    @Column(name = "original_registrar")
    private String originalRegistrar;

    @Column(name = "original_dns_host")
    private String originalDnsHost;

    @Column(name = "cname_suffix")
    private String cnameSuffix;

    @Column(name = "owner_id")
    private String ownerId;

    @Column(name = "owner_name")
    private String ownerName;

    @Column(name = "owner_type")
    private String ownerType;

    @Column(name = "plan_id")
    private String planId;

    @Column(name = "plan_name")
    private String planName;

    @Column(name = "plan_legacy_id")
    private String planLegacyId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "zone_metadata",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> zoneMetadata;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "zone_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> zoneDetails;

    @Column(name = "zone_created_at")
    private OffsetDateTime zoneCreatedAt;

    @Column(name = "zone_updated_at")
    private OffsetDateTime zoneUpdatedAt;

    @Column(name = "zone_activated_at")
    private OffsetDateTime zoneActivatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}