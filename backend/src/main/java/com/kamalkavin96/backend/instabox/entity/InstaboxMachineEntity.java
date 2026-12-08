package com.kamalkavin96.backend.instabox.entity;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "instabox_machines")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class InstaboxMachineEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, unique = true)
    private String machineId;

    @Column(name = "name")
    private String name;

    @Column(name = "desired_state")
    private String desiredState;

    @Column(name = "state")
    private String state;

    @Column(name = "revision")
    private Long revision;

    @Column(name = "operation_id")
    private String operationId;

    @Column(name = "template_id")
    private String templateId;

    @Column(name = "template_version")
    private String templateVersion;

    @Column(name = "template_digest")
    private String templateDigest;

    @Column(name = "vcpus")
    private Integer vcpus;

    @Column(name = "mem_mib")
    private Integer memMiB;

    @Column(name = "persistent_disk_gib")
    private Integer persistentDiskGiB;

    @Column(name = "root_disk_gib")
    private Integer rootDiskGiB;

    @Column(name = "storage_size_gib")
    private Integer storageSizeGiB;

    @Column(name = "storage_mount_path")
    private String storageMountPath;

    @Column(name = "storage_persistent")
    private Boolean storagePersistent;

    @Column(name = "storage_synced")
    private Boolean storageSynced;

    @Column(name = "snapshot_seq")
    private Long snapshotSeq;

    @Column(name = "runtime_ready")
    private Boolean runtimeReady;

    @Column(name = "processes_preserved")
    private Boolean processesPreserved;

    @Column(name = "auto_suspend_after_seconds")
    private Integer autoSuspendAfterSeconds;

    @Column(name = "max_run_minutes")
    private Integer maxRunMinutes;

    @Column(name = "run_started_at")
    private OffsetDateTime runStartedAt;

    @Column(name = "ready_at")
    private OffsetDateTime readyAt;

    @Column(name = "cooldown_until")
    private OffsetDateTime cooldownUntil;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    @Column(name = "vault")
    private Boolean vault;

    @Column(name = "guest_user")
    private String guestUser;

    @Column(name = "org_id")
    private String organizationId;

    @Column(name = "free")
    private Boolean free;

    @Column(name = "oom_kills")
    private Integer oomKills;

    @Column(name = "machine_created_at")
    private OffsetDateTime machineCreatedAt;

    @Column(name = "machine_updated_at")
    private OffsetDateTime machineUpdatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;

    // =====================================================
    // MACHINE RECREATION
    // =====================================================

    @Column(name = "generation")
    private Long generation = 1L;

    @Enumerated(EnumType.STRING)
    @Column(name = "recreation_status", length = 50)
    private InstaboxRecreationStatus recreationStatus = InstaboxRecreationStatus.IDLE;

    @Column(name = "active_job_id", length = 100)
    private String activeJobId;

    @Column(name = "previous_machine_id")
    private String previousMachineId;

    @Column(name = "replacement_machine_id")
    private String replacementMachineId;

    @Column(name = "recreation_started_at")
    private OffsetDateTime recreationStartedAt;

    @Column(name = "recreation_completed_at")
    private OffsetDateTime recreationCompletedAt;

    @Column(name = "recreation_error", length = 4000)
    private String recreationError;

    @Version
    @Column(name = "entity_version")
    private Long entityVersion;
}