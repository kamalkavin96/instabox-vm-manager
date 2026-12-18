package com.kamalkavin96.backend.instabox.entity.docker;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
    name = "instabox_docker_containers",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_ib_dc_machine_container", columnNames = {"machine_id", "container_id"})
    },
    indexes = {
        @Index(name = "idx_ib_dc_machine_id", columnList = "machine_id"),
        @Index(name = "idx_ib_dc_container_id", columnList = "container_id"),
        @Index(name = "idx_ib_dc_state", columnList = "state")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerContainerEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "machine_name", length = 128)
    private String machineName;

    @Column(name = "container_id", nullable = false, length = 128)
    private String containerId;

    @Column(name = "container_name", length = 255)
    private String containerName;

    @Column(name = "image", length = 512)
    private String image;

    @Column(name = "image_id", length = 160)
    private String imageId;

    @Column(name = "command", columnDefinition = "TEXT")
    private String command;

    @Column(name = "created_epoch_seconds")
    private Long createdEpochSeconds;

    @Column(name = "state", length = 64)
    private String state;

    @Column(name = "status", length = 255)
    private String status;

    @Column(name = "network_mode", length = 128)
    private String networkMode;

    @Column(name = "health_status", length = 64)
    private String healthStatus;

    @Column(name = "health_failing_streak")
    private Integer healthFailingStreak;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;

    @PrePersist
    @PreUpdate
    protected void onPersistOrUpdate() {
        if (syncedAt == null) {
            syncedAt = Instant.now();
        }
    }
}
