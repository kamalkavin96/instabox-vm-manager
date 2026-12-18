package com.kamalkavin96.backend.aiven.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@Entity
@Table(
    name = "aiven_projects",
    indexes = {
        @Index(name = "idx_aiven_project_org", columnList = "organization_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AivenProjectEntity extends AivenBaseEntity {
    @Column(name = "project_id", nullable = false, unique = true)
    private String projectId;

    @Column(name = "organization_id", nullable = false)
    private String organizationId;

    private String accountId;
    private String billingGroupId;
    private String parentId;
    private Integer basePort;

    // Additional project configuration
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode endOfLifeExtension;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode techEmails;

    // Synchronization
    private Instant syncedAt;
}
