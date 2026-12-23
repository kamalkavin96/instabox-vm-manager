package com.kamalkavin96.backend.cloudflare.entity;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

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
    name = "cloudflare_r2_buckets",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_cf_account_r2_bucket", columnNames = {"account_id", "bucket_name"})
    },
    indexes = {
        @Index(name = "idx_cf_r2_account", columnList = "account_id")
    }
)
public class CloudflareR2BucketEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "bucket_name", nullable = false)
    private String bucketName;

    @Column(name = "location")
    private String location;

    @Column(name = "jurisdiction")
    private String jurisdiction;

    @Column(name = "bucket_created_at")
    private OffsetDateTime bucketCreatedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "bucket_details", columnDefinition = "jsonb")
    private Map<String, Object> bucketDetails;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}
