package com.kamalkavin96.backend.oracle.entity;

import com.kamalkavin96.backend.oracle.enums.OracleStorageType;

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
        name = "oracle_storage_resources",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_oracle_storage_resource",
                        columnNames = {
                                "tenancy_id",
                                "resource_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_storage_tenancy",
                        columnList = "tenancy_id"
                ),
                @Index(
                        name = "idx_storage_compartment",
                        columnList = "compartment_id"
                ),
                @Index(
                        name = "idx_storage_type",
                        columnList = "resource_type"
                ),
                @Index(
                        name = "idx_storage_region",
                        columnList = "region"
                ),
                @Index(
                        name = "idx_storage_scope",
                        columnList = "tenancy_id,compartment_id,region,resource_type"
                )
        }
)
public class OracleStorageEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenancy_id", nullable = false, length = 512)
    private String tenancyId;

    @Column(name = "compartment_id", length = 512)
    private String compartmentId;

    @Column(name = "resource_id", nullable = false, length = 512)
    private String resourceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "resource_type", nullable = false)
    private OracleStorageType resourceType;

    @Column(nullable = false)
    private String region;

    private String availabilityDomain;

    private String displayName;

    private String lifecycleState;

    private Long sizeInGBs;

    private Long vpusPerGB;

    @Column(length = 512)
    private String sourceResourceId;

    @Column(length = 512)
    private String volumeGroupId;

    @Column(length = 512)
    private String kmsKeyId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> freeformTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Map<String, Object>> definedTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> resourceDetails;

    private OffsetDateTime resourceCreatedAt;

    private OffsetDateTime syncedAt;
}