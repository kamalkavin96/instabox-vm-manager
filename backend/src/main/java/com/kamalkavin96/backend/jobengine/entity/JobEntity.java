package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobControlAction;
import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;
import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_jobs", uniqueConstraints = {
                @UniqueConstraint(name = "uk_job_job_id", columnNames = "job_id"),
                @UniqueConstraint(name = "uk_job_submission_key", columnNames = {
                                "submission_scope", "submission_key"
                })
}, indexes = {
                @Index(name = "idx_job_dispatch", columnList = "status,next_execution_at,priority_weight"),
                @Index(name = "idx_job_provider", columnList = "provider,status"),
                @Index(name = "idx_job_resource", columnList = "resource_lock_key,status"),
                @Index(name = "idx_job_lease", columnList = "status,lease_until"),
                @Index(name = "idx_job_type", columnList = "job_type")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobEntity extends JobBaseEntity {

        @Column(name = "job_id", nullable = false, length = 64)
        private String jobId;

        @Column(name = "parent_job_id", length = 64)
        private String parentJobId;

        @Column(name = "job_type", nullable = false, length = 150)
        private String jobType;

        @Builder.Default
        @Column(name = "job_version", nullable = false)
        private Integer jobVersion = 1;

        @Column(name = "job_name", nullable = false, length = 255)
        private String jobName;

        @Column(name = "description", length = 2000)
        private String description;

        @Column(name = "provider", nullable = false, length = 80)
        private String provider;

        @Column(name = "account_id", length = 255)
        private String accountId;

        @Column(name = "resource_id", length = 255)
        private String resourceId;

        @Column(name = "resource_name", length = 255)
        private String resourceName;

        @Column(name = "resource_lock_key", length = 255)
        private String resourceLockKey;

        @Enumerated(EnumType.STRING)
        @Builder.Default
        @Column(name = "execution_type", nullable = false, length = 30)
        private JobExecutionType executionType = JobExecutionType.SEQUENTIAL;

        @Enumerated(EnumType.STRING)
        @Builder.Default
        @Column(name = "status", nullable = false, length = 40)
        private JobStatus status = JobStatus.QUEUED;

        @Enumerated(EnumType.STRING)
        @Builder.Default
        @Column(name = "priority", nullable = false, length = 30)
        private JobPriority priority = JobPriority.NORMAL;

        @Builder.Default
        @Column(name = "priority_weight", nullable = false)
        private Integer priorityWeight = 50;

        @Builder.Default
        @Column(name = "progress", nullable = false)
        private Integer progress = 0;

        @Builder.Default
        @Column(name = "total_steps", nullable = false)
        private Integer totalSteps = 0;

        @Builder.Default
        @Column(name = "completed_steps", nullable = false)
        private Integer completedSteps = 0;

        @Column(name = "current_step", length = 150)
        private String currentStep;

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "input_payload")
        private Map<String, Object> inputPayload = new HashMap<>();

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "context_payload")
        private Map<String, Object> contextPayload = new HashMap<>();

        @JdbcTypeCode(SqlTypes.JSON)
        @Builder.Default
        @Column(name = "output_payload")
        private Map<String, Object> outputPayload = new HashMap<>();

        @Column(name = "error_code", length = 100)
        private String errorCode;

        @Column(name = "error_message", length = 4000)
        private String errorMessage;

        @Column(name = "processor_id", length = 100)
        private String processorId;

        @Column(name = "lease_until")
        private Instant leaseUntil;

        @Builder.Default
        @Column(name = "fencing_token", nullable = false)
        private Long fencingToken = 0L;

        @Column(name = "next_execution_at")
        private Instant nextExecutionAt;

        @Builder.Default
        @Column(name = "retry_count", nullable = false)
        private Integer retryCount = 0;

        @Builder.Default
        @Column(name = "max_retries", nullable = false)
        private Integer maxRetries = 3;

        @Column(name = "created_by", length = 255)
        private String createdBy;

        @Column(name = "correlation_id", length = 100)
        private String correlationId;

        @Column(name = "started_at")
        private Instant startedAt;

        @Column(name = "completed_at")
        private Instant completedAt;

        @Column(name = "last_heartbeat_at")
        private Instant lastHeartbeatAt;

        @Column(name = "submission_key", length = 100)
        private String submissionKey;

        @Column(name = "submission_scope", length = 64)
        private String submissionScope;

        @Column(name = "submission_hash", length = 64)
        private String submissionHash;

        @Enumerated(EnumType.STRING)
        @Column(name = "requested_action", length = 30)
        private JobControlAction requestedAction;

        @Column(name = "action_requested_at")
        private Instant actionRequestedAt;

        @Enumerated(EnumType.STRING)
        @Column(name = "paused_from_status", length = 30)
        private JobStatus pausedFromStatus;

        @Column(name = "paused_at")
        private Instant pausedAt;

        @Column(name = "cancelled_at")
        private Instant cancelledAt;
}