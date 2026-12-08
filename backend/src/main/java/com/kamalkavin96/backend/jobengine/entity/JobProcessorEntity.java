package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobProcessorStatus;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_processors", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_processor_id", columnNames = "processor_id")
}, indexes = {
        @Index(name = "idx_processor_heartbeat", columnList = "status,last_heartbeat_at")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobProcessorEntity extends JobBaseEntity {

    @Column(name = "processor_id", nullable = false, length = 100)
    private String processorId;

    @Column(name = "processor_name", length = 255)
    private String processorName;

    @Column(name = "hostname", length = 255)
    private String hostname;

    @Column(name = "ip_address", length = 100)
    private String ipAddress;

    @Column(name = "process_id")
    private Long processId;

    @Column(name = "application_version", length = 100)
    private String applicationVersion;

    @Column(name = "java_version", length = 100)
    private String javaVersion;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "status", nullable = false, length = 30)
    private JobProcessorStatus status = JobProcessorStatus.STARTING;

    @Builder.Default
    @Column(name = "consumer_concurrency", nullable = false)
    private Integer consumerConcurrency = 3;

    @Builder.Default
    @Column(name = "max_concurrent_executions", nullable = false)
    private Integer maxConcurrentExecutions = 10;

    @Builder.Default
    @Column(name = "active_executions", nullable = false)
    private Integer activeExecutions = 0;

    @Builder.Default
    @Column(name = "completed_executions", nullable = false)
    private Long completedExecutions = 0L;

    @Builder.Default
    @Column(name = "failed_executions", nullable = false)
    private Long failedExecutions = 0L;

    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    @Column(name = "metadata")
    private Map<String, Object> metadata = new HashMap<>();

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "last_heartbeat_at")
    private Instant lastHeartbeatAt;

    @Column(name = "stopped_at")
    private Instant stoppedAt;
}