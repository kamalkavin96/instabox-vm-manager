package com.kamalkavin96.backend.cloudflare.entity;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "cloudflare_workers",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_cf_account_worker",
                        columnNames = {
                                "account_id",
                                "worker_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_cf_worker_account",
                        columnList = "account_id"
                )
        }
)
@Data
@AllArgsConstructor
@NoArgsConstructor
public class CloudflareWorkerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "worker_id", nullable = false)
    private String workerId;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "logpush")
    private Boolean logpush;

    @Column(name = "observability_enabled")
    private Boolean observabilityEnabled;

    @Column(name = "subdomain_enabled")
    private Boolean subdomainEnabled;

    @Column(name = "previews_enabled")
    private Boolean previewsEnabled;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb")
    private List<String> tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "observability", columnDefinition = "jsonb")
    private Map<String, Object> observability;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "subdomain", columnDefinition = "jsonb")
    private Map<String, Object> subdomain;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tail_consumers", columnDefinition = "jsonb")
    private List<Map<String, Object>> tailConsumers;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "worker_details", columnDefinition = "jsonb")
    private Map<String, Object> workerDetails;

    @Column(name = "worker_created_at")
    private OffsetDateTime workerCreatedAt;

    @Column(name = "worker_updated_at")
    private OffsetDateTime workerUpdatedAt;

    @Column(name = "worker_deployed_at")
    private OffsetDateTime workerDeployedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}