package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobAttemptStatus;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_attempts", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_step_attempt", columnNames = {
                "job_id",
                "step_name",
                "attempt_number"
        })
}, indexes = {
        @Index(name = "idx_attempt_job", columnList = "job_id,step_name")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobAttemptEntity extends JobBaseEntity {

    @Column(name = "job_id", nullable = false, length = 64)
    private String jobId;

    @Column(name = "step_name", nullable = false, length = 150)
    private String stepName;

    @Column(name = "attempt_number", nullable = false)
    private Integer attemptNumber;

    @Column(name = "processor_id", length = 100)
    private String processorId;

    @Column(name = "fencing_token", nullable = false)
    private Long fencingToken;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "status", nullable = false, length = 40)
    private JobAttemptStatus status = JobAttemptStatus.RUNNING;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "error_code", length = 100)
    private String errorCode;

    @Column(name = "error_message", length = 4000)
    private String errorMessage;

    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    @Column(name = "metadata")
    private Map<String, Object> metadata = new HashMap<>();
}