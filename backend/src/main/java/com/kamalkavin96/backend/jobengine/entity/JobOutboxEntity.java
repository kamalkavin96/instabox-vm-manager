package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobEventType;
import com.kamalkavin96.backend.jobengine.enums.JobOutboxStatus;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_outbox", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_outbox_event", columnNames = "event_id")
}, indexes = {
        @Index(name = "idx_outbox_publish", columnList = "status,next_attempt_at"),
        @Index(name = "idx_outbox_job", columnList = "job_id"),
        @Index(name = "idx_outbox_lease", columnList = "status,lease_until")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobOutboxEntity extends JobBaseEntity {

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "job_id", nullable = false, length = 64)
    private String jobId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 50)
    private JobEventType eventType;

    @Column(name = "topic", nullable = false, length = 255)
    private String topic;

    @Column(name = "message_key", nullable = false, length = 255)
    private String messageKey;

    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    @Column(name = "payload", nullable = false)
    private Map<String, Object> payload = new HashMap<>();

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "status", nullable = false, length = 40)
    private JobOutboxStatus status = JobOutboxStatus.PENDING;

    @Builder.Default
    @Column(name = "attempt_count", nullable = false)
    private Integer attemptCount = 0;

    @Builder.Default
    @Column(name = "max_attempts", nullable = false)
    private Integer maxAttempts = 10;

    @Column(name = "next_attempt_at")
    private Instant nextAttemptAt;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "publisher_id", length = 100)
    private String publisherId;

    @Column(name = "lease_until")
    private Instant leaseUntil;

    @Column(name = "kafka_partition")
    private Integer kafkaPartition;

    @Column(name = "kafka_offset")
    private Long kafkaOffset;

    @Column(name = "error_message", length = 4000)
    private String errorMessage;
}