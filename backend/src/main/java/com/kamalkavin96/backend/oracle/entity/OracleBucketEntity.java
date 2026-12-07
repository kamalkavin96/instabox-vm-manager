package com.kamalkavin96.backend.oracle.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
    name = "oracle_object_storage_buckets",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_oracle_bucket",
            columnNames = {
                "tenancy_id",
                "region",
                "namespace_name",
                "bucket_name"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_bucket_tenancy",
            columnList = "tenancy_id"
        ),
        @Index(
            name = "idx_bucket_compartment",
            columnList = "compartment_id"
        ),
        @Index(
            name = "idx_bucket_region",
            columnList = "region"
        )
    }
)
public class OracleBucketEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenancy_id", nullable = false, length = 512)
    private String tenancyId;

    @Column(name = "compartment_id", nullable = false, length = 512)
    private String compartmentId;

    @Column(name = "namespace_name", nullable = false)
    private String namespaceName;

    @Column(name = "bucket_name", nullable = false)
    private String bucketName;

    @Column(nullable = false)
    private String region;

    private String bucketId;

    private String storageTier;

    private String publicAccessType;

    private String versioning;

    private Boolean objectEventsEnabled;

    private Boolean replicationEnabled;

    private Boolean readOnly;

    private Long approximateCount;

    private Long approximateSize;

    @Column(length = 512)
    private String kmsKeyId;

    private String etag;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> metadata;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> freeformTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Map<String, Object>> definedTags;

    private OffsetDateTime bucketCreatedAt;

    private OffsetDateTime syncedAt;
}