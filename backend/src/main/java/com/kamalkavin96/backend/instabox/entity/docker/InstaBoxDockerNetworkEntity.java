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
    name = "instabox_docker_networks",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_ib_dn_machine_network", columnNames = {"machine_id", "network_id"})
    },
    indexes = {
        @Index(name = "idx_ib_dn_machine_id", columnList = "machine_id"),
        @Index(name = "idx_ib_dn_network_name", columnList = "network_name")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerNetworkEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "machine_name", length = 128)
    private String machineName;

    @Column(name = "network_id", nullable = false, length = 128)
    private String networkId;

    @Column(name = "network_name", length = 255)
    private String networkName;

    @Column(name = "driver", length = 128)
    private String driver;

    @Column(name = "scope", length = 64)
    private String scope;

    @Column(name = "subnet", length = 128)
    private String subnet;

    @Column(name = "gateway", length = 64)
    private String gateway;

    @Column(name = "internal_network")
    private Boolean internalNetwork;

    @Column(name = "attachable")
    private Boolean attachable;

    @Column(name = "ingress")
    private Boolean ingress;

    @Column(name = "enable_ipv6")
    private Boolean enableIpv6;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
