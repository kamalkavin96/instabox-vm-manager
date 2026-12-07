package com.kamalkavin96.backend.oracle.entity;

import jakarta.persistence.*;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(
    name = "oracle_instances",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_oracle_instance",
            columnNames = {"tenancy_id", "instance_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_oracle_instance_scope",
            columnList = "tenancy_id,compartment_id,region"
        ),
        @Index(
            name = "idx_oracle_instance_state",
            columnList = "lifecycle_state"
        )
    }
)
public class OracleInstanceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenancy_id", nullable = false, length = 255)
    private String tenancyId;

    @Column(name = "compartment_id", nullable = false, length = 255)
    private String compartmentId;

    @Column(name = "instance_id", nullable = false, length = 255)
    private String instanceId;

    @Column(nullable = false)
    private String region;

    private String availabilityDomain;

    private String faultDomain;

    private String displayName;

    private String shape;

    private Float ocpus;

    private Float memoryInGBs;

    private String processorDescription;

    @Column(name = "lifecycle_state")
    private String lifecycleState;

    @Column(length = 255)
    private String imageId;

    private String publicIp;

    private String privateIp;

    @Column(length = 255)
    private String subnetId;

    @Column(length = 255)
    private String vnicId;

    private Boolean networkDetailsAvailable;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<Map<String, Object>> vnics;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> freeformTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Map<String, Object>> definedTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> instanceDetails;

    private OffsetDateTime instanceCreatedAt;

    private OffsetDateTime syncedAt;
}