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
    name = "instabox_docker_container_networks",
    indexes = {
        @Index(name = "idx_ib_dcn_machine_container", columnList = "machine_id, container_id"),
        @Index(name = "idx_ib_dcn_network_id", columnList = "network_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstaBoxDockerContainerNetworkEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, length = 128)
    private String machineId;

    @Column(name = "container_id", nullable = false, length = 128)
    private String containerId;

    @Column(name = "network_name", length = 255)
    private String networkName;

    @Column(name = "network_id", length = 128)
    private String networkId;

    @Column(name = "endpoint_id", length = 128)
    private String endpointId;

    @Column(name = "gateway", length = 64)
    private String gateway;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "ip_prefix_len")
    private Integer ipPrefixLen;

    @Column(name = "mac_address", length = 64)
    private String macAddress;

    @Column(name = "ipv6_gateway", length = 64)
    private String ipv6Gateway;

    @Column(name = "global_ipv6_address", length = 64)
    private String globalIpv6Address;

    @Column(name = "global_ipv6_prefix_len")
    private Integer globalIpv6PrefixLen;

    @Column(name = "gw_priority")
    private Integer gwPriority;

    @Column(name = "synced_at", nullable = false)
    private Instant syncedAt;
}
