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
    name = "instabox_docker_images",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_ib_di_machine_image", columnNames = {"machine_id", "image_id"})
    },
    indexes = {
        @Index(name = "idx_ib_di_machine_id", columnList = "machine_id"),
        @Index(name = "idx_ib_di_repository", columnList = "repository")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerImageEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "machine_name", length = 128)
    private String machineName;

    @Column(name = "image_id", nullable = false, length = 160)
    private String imageId;

    @Column(name = "repository", length = 255)
    private String repository;

    @Column(name = "tag", length = 128)
    private String tag;

    @Column(name = "repo_digest", length = 255)
    private String repoDigest;

    @Column(name = "architecture", length = 64)
    private String architecture;

    @Column(name = "os", length = 64)
    private String os;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "virtual_size_bytes")
    private Long virtualSizeBytes;

    @Column(name = "created_epoch_seconds")
    private Long createdEpochSeconds;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
