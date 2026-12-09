package com.kamalkavin96.backend.oracle.entity;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(
    name = "oracle_compartments",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_oracle_compartment",
            columnNames = {"tenancy_id", "compartment_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_oracle_compartment_tenancy",
            columnList = "tenancy_id"
        ),
        @Index(
            name = "idx_oracle_compartment_parent",
            columnList = "tenancy_id,parent_compartment_id"
        ),
        @Index(
            name = "idx_oracle_compartment_status",
            columnList = "lifecycle_state"
        )
    }
)
public class OracleCompartmentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenancy_id", nullable = false, length = 255)
    private String tenancyId;

    @Column(name = "compartment_id", nullable = false, length = 255)
    private String compartmentId;

    @Column(name = "parent_compartment_id", length = 255)
    private String parentCompartmentId;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "lifecycle_state")
    private String lifecycleState;

    @Column(name = "is_accessible")
    private Boolean accessible;

    @Column(name = "root_compartment", nullable = false)
    private boolean rootCompartment;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "freeform_tags", columnDefinition = "jsonb")
    private Map<String, String> freeformTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "defined_tags", columnDefinition = "jsonb")
    private Map<String, Map<String, Object>> definedTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "compartment_details", columnDefinition = "jsonb")
    private Map<String, Object> compartmentDetails;

    @Column(name = "compartment_created_at")
    private OffsetDateTime compartmentCreatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}