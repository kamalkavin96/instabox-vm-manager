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
        name = "cloudflare_dns_records",

        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_cf_dns_record",
                        columnNames = {
                                "account_id",
                                "zone_id",
                                "record_id"
                        }
                )
        },

        indexes = {
                @Index(
                        name = "idx_cf_dns_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_cf_dns_zone",
                        columnList = "zone_id"
                ),
                @Index(
                        name = "idx_cf_dns_type",
                        columnList = "type"
                ),
                @Index(
                        name = "idx_cf_dns_name",
                        columnList = "name"
                )
        }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CloudflareDnsRecordEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "zone_id", nullable = false)
    private String zoneId;

    @Column(name = "zone_name")
    private String zoneName;

    @Column(name = "record_id", nullable = false)
    private String recordId;

    @Column(name = "name", nullable = false, length = 253)
    private String name;

    @Column(name = "type", nullable = false)
    private String type;

    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    @Column(name = "ttl")
    private Integer ttl;

    @Column(name = "proxied")
    private Boolean proxied;

    @Column(name = "proxiable")
    private Boolean proxiable;

    @Column(name = "priority")
    private Integer priority;

    @Column(name = "comment", columnDefinition = "TEXT")
    private String comment;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb")
    private List<String> tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "record_data", columnDefinition = "jsonb")
    private Map<String, Object> data;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings", columnDefinition = "jsonb")
    private Map<String, Object> settings;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "record_details", columnDefinition = "jsonb")
    private Map<String, Object> recordDetails;

    @Column(name = "record_created_at")
    private OffsetDateTime recordCreatedAt;

    @Column(name = "record_updated_at")
    private OffsetDateTime recordUpdatedAt;

    @Column(name = "comment_modified_at")
    private OffsetDateTime commentModifiedAt;

    @Column(name = "tags_modified_at")
    private OffsetDateTime tagsModifiedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}