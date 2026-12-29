package com.kamalkavin96.schedular.jobs.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.Map;

/** One durable configuration and lease per provider/job key; no JVM object is serialized. */
@Entity
@Table(name = "provider_jobs", uniqueConstraints = @UniqueConstraint(name = "uq_provider_job", columnNames = {"provider", "job_key"}))
@Getter @Setter
public class ProviderJobEntity {
    @Id @Column(length = 100) private String id;
    @Column(nullable = false, length = 40) private String provider;
    @Column(name = "job_key", nullable = false, length = 60) private String jobKey;
    @Column(nullable = false) private boolean enabled;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb") private Map<String, Object> config;
    @Column(name = "config_revision", nullable = false) private long configRevision;
    private Instant nextRunAt;
    @Column(length = 100) private String workerOwner;
    @Column(length = 100) private String workerName;
    private Instant leaseUntil;
    private Instant heartbeatAt;
    private Instant lastStartedAt;
    private Instant lastFinishedAt;
    @Column(nullable = false, length = 24) private String status;
    @Column(length = 240) private String lastError;
    @Column(name = "run_count", nullable = false) private long runCount;
    @Column(name = "last_processed_count", nullable = false) private int lastProcessedCount;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
}
