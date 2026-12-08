package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_logs", indexes = {
        @Index(name = "idx_job_log_time", columnList = "job_id,logged_at"),
        @Index(name = "idx_job_log_step", columnList = "job_id,step_name")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_id", nullable = false, length = 64)
    private String jobId;

    @Column(name = "step_name", length = 150)
    private String stepName;

    @Column(name = "processor_id", length = 100)
    private String processorId;

    @Column(name = "attempt_number")
    private Integer attemptNumber;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "log_level", nullable = false, length = 20)
    private JobLogLevel logLevel = JobLogLevel.INFO;

    @Column(name = "message", nullable = false, length = 8000)
    private String message;

    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    @Column(name = "metadata")
    private Map<String, Object> metadata = new HashMap<>();

    @Column(name = "logged_at", nullable = false)
    private Instant loggedAt;

    @PrePersist
    protected void onCreate() {

        if (loggedAt == null) {
            loggedAt = Instant.now();
        }
    }
}