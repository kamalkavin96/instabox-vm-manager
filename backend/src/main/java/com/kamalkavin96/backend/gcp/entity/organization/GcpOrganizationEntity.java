package com.kamalkavin96.backend.gcp.entity.organization;

import java.time.OffsetDateTime;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
        name = "gcp_organizations",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_gcp_account_organization",
                        columnNames = {
                                "account_id",
                                "organization_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_gcp_org_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_gcp_org_organization",
                        columnList = "organization_id"
                )
        }
)
public class GcpOrganizationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "organization_id", nullable = false)
    private String organizationId;

    private String resourceName;

    private String displayName;

    private String state;

    private String directoryCustomerId;

    private String etag;

    private OffsetDateTime organizationCreatedAt;

    private OffsetDateTime organizationUpdatedAt;

    private OffsetDateTime organizationDeletedAt;

    private OffsetDateTime syncedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> organizationDetails;
}