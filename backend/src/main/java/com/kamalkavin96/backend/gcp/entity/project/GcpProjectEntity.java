package com.kamalkavin96.backend.gcp.entity.project;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Getter
@Setter
@Table(
    name = "gcp_projects",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_gcp_account_project",
            columnNames = {
                "account_id",
                "project_number"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_gcp_project_account",
            columnList = "account_id"
        ),
        @Index(
            name = "idx_gcp_project_id",
            columnList = "project_id"
        ),
        @Index(
            name = "idx_gcp_project_parent",
            columnList = "parent"
        ),
        @Index(
            name = "idx_gcp_project_state",
            columnList = "state"
        )
    }
)
public class GcpProjectEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "project_number", nullable = false)
    private String projectNumber;

    @Column(name = "project_id", nullable = false)
    private String projectId;

    private String resourceName;

    private String displayName;

    private String parent;

    private String parentType;

    private String parentId;

    private String state;

    private String etag;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> labels;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> projectDetails;

    private OffsetDateTime projectCreatedAt;

    private OffsetDateTime projectUpdatedAt;

    private OffsetDateTime projectDeletedAt;

    private OffsetDateTime syncedAt;
}