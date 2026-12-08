package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;
import com.kamalkavin96.backend.jobengine.enums.JobStepStatus;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_steps", uniqueConstraints = {
                @UniqueConstraint(name = "uk_job_step_name", columnNames = { "job_id", "step_name" }),
                @UniqueConstraint(name = "uk_job_step_order", columnNames = { "job_id", "step_order" })
}, indexes = {
                @Index(name = "idx_job_step_status", columnList = "job_id,status"),
                @Index(name = "idx_job_step_retry", columnList = "status,next_retry_at")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobStepEntity extends JobBaseEntity {

        @Column(name = "job_id", nullable = false, length = 64)
        private String jobId;

        @Column(name = "step_name", nullable = false, length = 150)
        private String stepName;

        @Column(name = "display_name", length = 255)
        private String displayName;

        @Column(name = "step_order", nullable = false)
        private Integer stepOrder;

        @Enumerated(EnumType.STRING)
        @Builder.Default
        @Column(name = "status", nullable = false, length = 40)
        private JobStepStatus status = JobStepStatus.PENDING;

        @Builder.Default
        @Column(name = "attempt_count", nullable = false)
        private Integer attemptCount = 0;

        @Builder.Default
        @Column(name = "max_attempts", nullable = false)
        private Integer maxAttempts = 3;

        @Builder.Default
        @Column(name = "timeout_seconds", nullable = false)
        private Long timeoutSeconds = 120L;

        @Builder.Default
        @Column(name = "progress_weight", nullable = false)
        private Integer progressWeight = 1;

        @Column(name = "idempotency_key", length = 255)
        private String idempotencyKey;

        @Column(name = "external_operation_id", length = 255)
        private String externalOperationId;

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "input_payload")
        private Map<String, Object> inputPayload = new HashMap<>();

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "output_payload")
        private Map<String, Object> outputPayload = new HashMap<>();

        @Column(name = "error_code", length = 100)
        private String errorCode;

        @Column(name = "error_message", length = 4000)
        private String errorMessage;

        @Column(name = "next_retry_at")
        private Instant nextRetryAt;

        @Column(name = "started_at")
        private Instant startedAt;

        @Column(name = "completed_at")
        private Instant completedAt;

        @Column(name = "duration_ms")
        private Long durationMs;

        @Enumerated(EnumType.STRING)
        @Builder.Default
        @Column(name = "recovery_strategy", nullable = false, length = 30)
        private JobRecoveryStrategy recoveryStrategy = JobRecoveryStrategy.MANUAL;

        @Builder.Default
        @Column(name = "max_waiting_seconds", nullable = false)
        private Long maxWaitingSeconds = 600L;

        @Builder.Default
        @Column(name = "poll_count", nullable = false)
        private Integer pollCount = 0;

        @Builder.Default
        @Column(name = "retry_count", nullable = false)
        private Integer retryCount = 0;

        @Column(name = "waiting_since")
        private Instant waitingSince;

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "retry_policy")
        private Map<String, Object> retryPolicy = new HashMap<>();

        @Builder.Default
        @Column(name = "recovery_pending")
        private Boolean recoveryPending = false;

        @Builder.Default
        @Column(name = "recovery_count")
        private Integer recoveryCount = 0;

        @Column(name = "last_recovery_at")
        private Instant lastRecoveryAt;

        @Column(name = "recovery_reason", length = 2000)
        private String recoveryReason;

        
}