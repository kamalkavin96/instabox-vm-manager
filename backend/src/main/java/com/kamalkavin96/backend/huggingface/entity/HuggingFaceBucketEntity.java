package com.kamalkavin96.backend.huggingface.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Entity
@Table(
    name = "huggingface_buckets",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_hf_account_bucket", columnNames = {"account_id", "bucket_id"})
    },
    indexes = {
        @Index(name = "idx_hf_bucket_account", columnList = "account_id")
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HuggingFaceBucketEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "internal_id")
    private String internalId;

    @Column(name = "bucket_id", nullable = false)
    private String bucketId;

    @Column(name = "bucket_name", nullable = false)
    private String bucketName;

    @Column(name = "owner", nullable = false)
    private String owner;

    @Column(name = "author")
    private String author;

    @Column(name = "private_bucket")
    private Boolean privateBucket;

    @Column(name = "size")
    private Long size;

    @Column(name = "total_files")
    private Long totalFiles;

    @Column(name = "repo_type")
    private String repoType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "cdn_regions", columnDefinition = "jsonb")
    private List<Map<String, String>> cdnRegions;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "bucket_details", columnDefinition = "jsonb")
    private Map<String, Object> bucketDetails;

    @Column(name = "bucket_created_at")
    private OffsetDateTime bucketCreatedAt;

    @Column(name = "bucket_updated_at")
    private OffsetDateTime bucketUpdatedAt;

    // Cloud Manager metadata is independent of upstream and never overwritten by sync.
    // Dedicated local-info updates use an explicit native UPDATE statement.
    @Column(name = "manager_alias", length = 120, updatable = false)
    private String managerAlias;

    @Column(name = "manager_description", columnDefinition = "TEXT", updatable = false)
    private String managerDescription;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}
