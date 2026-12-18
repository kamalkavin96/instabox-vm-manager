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
    name = "instabox_docker_container_image_descriptions",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_ib_dcid_machine_container", columnNames = {"machine_id", "container_id"})
    },
    indexes = {
        @Index(name = "idx_ib_dcid_machine_container", columnList = "machine_id, container_id"),
        @Index(name = "idx_ib_dcid_digest", columnList = "digest")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerContainerImageDescriptionEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "container_id", nullable = false, length = 128)
    private String containerId;

    @Column(name = "image_id", length = 160)
    private String imageId;

    @Column(name = "media_type", length = 128)
    private String mediaType;

    @Column(name = "digest", length = 160)
    private String digest;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "architecture", length = 64)
    private String architecture;

    @Column(name = "os", length = 64)
    private String os;

    @Column(name = "bashbrew_arch", length = 64)
    private String bashbrewArch;

    @Column(name = "base_digest", length = 160)
    private String baseDigest;

    @Column(name = "base_name", length = 255)
    private String baseName;

    @Column(name = "oci_created", length = 128)
    private String ociCreated;

    @Column(name = "oci_revision", length = 160)
    private String ociRevision;

    @Column(name = "oci_source", columnDefinition = "TEXT")
    private String ociSource;

    @Column(name = "oci_url", columnDefinition = "TEXT")
    private String ociUrl;

    @Column(name = "oci_version", length = 128)
    private String ociVersion;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
