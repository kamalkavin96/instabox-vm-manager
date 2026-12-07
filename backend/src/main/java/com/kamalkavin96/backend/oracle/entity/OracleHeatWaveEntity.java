package com.kamalkavin96.backend.oracle.entity;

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
        name = "oracle_heatwave_db_systems",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_oracle_heatwave_tenancy_db",
                        columnNames = {
                                "tenancy_id",
                                "db_system_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_heatwave_tenancy",
                        columnList = "tenancy_id"
                ),
                @Index(
                        name = "idx_heatwave_compartment",
                        columnList = "compartment_id"
                ),
                @Index(
                        name = "idx_heatwave_region",
                        columnList = "region"
                )
        }
)
public class OracleHeatWaveEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenancy_id", nullable = false, length = 512)
    private String tenancyId;

    @Column(name = "compartment_id", nullable = false, length = 512)
    private String compartmentId;

    @Column(name = "db_system_id", nullable = false, length = 512)
    private String dbSystemId;

    @Column(nullable = false)
    private String region;

    private String displayName;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String lifecycleState;

    private String lifecycleDetails;

    private String shapeName;

    private String mysqlVersion;

    private String availabilityDomain;

    private String faultDomain;

    private String configurationId;

    private String subnetId;

    private String hostnameLabel;

    private String ipAddress;

    private Integer port;

    private Integer portX;

    private Integer dataStorageSizeInGBs;

    private Boolean highlyAvailable;

    private Boolean heatWaveClusterAttached;

    private Boolean backupEnabled;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> freeformTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Map<String, Object>> definedTags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> dbSystemDetails;

    private OffsetDateTime dbCreatedAt;

    private OffsetDateTime dbUpdatedAt;

    private OffsetDateTime syncedAt;
}