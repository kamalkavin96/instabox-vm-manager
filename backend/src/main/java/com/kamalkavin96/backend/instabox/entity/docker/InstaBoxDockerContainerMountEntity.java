package com.kamalkavin96.backend.instabox.entity.docker;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
    name = "instabox_docker_container_mounts",
    indexes = {
        @Index(name = "idx_ib_dcm_machine_container", columnList = "machine_id, container_id"),
        @Index(name = "idx_ib_dcm_volume_name", columnList = "volume_name")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerContainerMountEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "container_id", nullable = false, length = 128)
    private String containerId;

    @Column(name = "mount_type", length = 64)
    private String mountType;

    @Column(name = "volume_name", length = 255)
    private String volumeName;

    @Column(name = "source_path", columnDefinition = "TEXT")
    private String sourcePath;

    @Column(name = "destination_path", columnDefinition = "TEXT")
    private String destinationPath;

    @Column(name = "driver", length = 128)
    private String driver;

    @Column(name = "mount_mode", length = 64)
    private String mountMode;

    @Column(name = "is_read_write")
    private Boolean readWrite;

    @Column(name = "propagation", length = 64)
    private String propagation;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
