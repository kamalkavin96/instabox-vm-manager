package com.kamalkavin96.schedular.instabox.manager.entity;

import com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.Phase;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;

/** Latest durable scheduling state and trace, exactly one row per Instabox VM ID. */
@Entity
@Table(name = "instabox_vm_cycles", indexes = @Index(name = "idx_instabox_cycle_due", columnList = "enabled,next_check_at"))
@Getter @Setter
public class InstaboxVmCycleEntity {
    @Id @Column(name = "machine_id", length = 128) private String machineId;
    @Version private Long version;
    @Column(nullable = false) private boolean enabled;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private Phase phase;
    @Column(length = 64) private String state;
    @Column(length = 64) private String desiredState;
    private Long providerRevision;
    @Column(length = 128) private String providerOperationId;
    private Boolean runtimeReady;
    private Boolean vault;
    private Integer maxRunMinutes;
    private Integer autoSuspendAfterSeconds;
    private Instant runStartedAt;
    private Instant cycleRunStart;
    private Instant lastCycledRunStart;
    private Instant cooldownUntil;
    private Instant lastCooldownUntil;
    @Column(name = "next_check_at") private Instant nextCheckAt;
    private Instant nextSuspendAt;
    private Instant nextResumeAt;
    private Instant phaseSince;
    private Instant lastCheckedAt;
    private Instant lastSuspendRequestedAt;
    private Instant lastSuspendAcceptedAt;
    private Instant lastSuspendedAt;
    private Instant lastResumeRequestedAt;
    private Instant lastResumeAcceptedAt;
    private Instant lastResumedAt;
    @Column(length = 128) private String pendingToken;
    @Column(length = 128) private String pendingOperationId;
    @Column(length = 128) private String suspendOperationId;
    @Column(length = 128) private String lastSuspendOperationId;
    @Column(length = 128) private String lastResumeOperationId;
    @Column(length = 240) private String message;
    @Column(length = 240) private String lastError;
    @Column(length = 240) private String lastFailureMessage;
    private Instant lastFailureAt;
    @Column(nullable = false) private long confirmedSuspensions;
    @Column(nullable = false) private long confirmedResumes;
    @Column(nullable = false) private long completedCycles;
    @Column(nullable = false) private int readFailures;
    @Column(nullable = false) private Instant updatedAt;
}
