package com.kamalkavin96.backend.jobengine.entity;

import jakarta.persistence.*;

import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "job_resource_locks", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_resource_lock", columnNames = "lock_key")
}, indexes = {
        @Index(name = "idx_resource_lock_job", columnList = "owner_job_id")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobResourceLockEntity extends JobBaseEntity {

    @Column(name = "lock_key", nullable = false, length = 255)
    private String lockKey;

    @Column(name = "owner_job_id", nullable = false, length = 64)
    private String ownerJobId;

    @Column(name = "processor_id", length = 100)
    private String processorId;

    @Column(name = "provider", nullable = false, length = 80)
    private String provider;

    @Column(name = "resource_id", length = 255)
    private String resourceId;

    @Column(name = "acquired_at", nullable = false)
    private Instant acquiredAt;

    @Builder.Default
    @Column(name = "fencing_token", nullable = false)
    private Long fencingToken = 0L;
}