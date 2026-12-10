package com.kamalkavin96.backend.aiven.entity.postgresql;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
        name = "aiven_postgresql_configurations",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_pg_configuration_service",
                        columnNames = "service_id"
                )
        }
)
public class AivenPostgresConfigEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "service_id",
            nullable = false
    )
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(length = 100)
    private String serviceVersion;

    @Column(length = 100)
    private String defaultVersion;

    @Column(length = 100)
    private String latestAvailableVersion;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode userConfig;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode configSchema;

    private Instant configSyncedAt;

    private Instant schemaSyncedAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private Long version;

    @PrePersist
    protected void onCreate() {

        Instant now = Instant.now();

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {

        updatedAt = Instant.now();
    }
}