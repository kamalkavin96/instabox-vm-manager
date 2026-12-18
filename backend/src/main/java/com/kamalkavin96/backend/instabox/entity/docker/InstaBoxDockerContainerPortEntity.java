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
    name = "instabox_docker_container_ports",
    indexes = {
        @Index(name = "idx_ib_dcp_machine_container", columnList = "machine_id, container_id"),
        @Index(name = "idx_ib_dcp_public_port", columnList = "public_port"),
        @Index(name = "idx_ib_dcp_private_port", columnList = "private_port")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerContainerPortEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "container_id", nullable = false, length = 128)
    private String containerId;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "private_port")
    private Integer privatePort;

    @Column(name = "public_port")
    private Integer publicPort;

    @Column(name = "port_type", length = 32)
    private String portType;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
