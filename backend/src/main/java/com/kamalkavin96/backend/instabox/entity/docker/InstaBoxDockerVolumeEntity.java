package com.kamalkavin96.backend.instabox.entity.docker;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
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
    name = "instabox_docker_volumes",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_ib_dv_machine_volume", columnNames = {"machine_id", "volume_name"})
    },
    indexes = {
        @Index(name = "idx_ib_dv_machine_id", columnList = "machine_id"),
        @Index(name = "idx_ib_dv_volume_name", columnList = "volume_name")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerVolumeEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "machine_name", length = 128)
    private String machineName;

    @Column(name = "volume_name", nullable = false, length = 255)
    private String volumeName;

    @Column(name = "driver", length = 128)
    private String driver;

    @Column(name = "scope", length = 64)
    private String scope;

    @Column(name = "mountpoint", columnDefinition = "TEXT")
    private String mountpoint;

    @Column(name = "created_at_raw", length = 128)
    private String createdAtRaw;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
