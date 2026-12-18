package com.kamalkavin96.backend.tailscale.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@Entity
@Table(
    name = "tailscale_devices",
    uniqueConstraints = { 
        @UniqueConstraint( name = "uk_tailscale_account_device", columnNames = {"account_id", "device_id"}) 
    },
    indexes = { 
        @Index(name = "idx_tailscale_device_account", columnList = "account_id"), 
        @Index(name = "idx_tailscale_device_hostname", columnList = "hostname") 
    }
)
public class TailscaleDeviceEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "device_id", nullable = false)
    private String deviceId;

    private String nodeId;
    private String name;
    private String hostname;

    @Column(name = "device_user")
    private String user;

    private String os;
    private String clientVersion;
    private String ipv4;
    private String ipv6;
    private Boolean authorized;
    private Boolean keyExpiryDisabled;
    private Boolean updateAvailable;
    private Boolean isExternal;
    private Boolean blocksIncomingConnections;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> addresses;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> advertisedRoutes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> enabledRoutes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> deviceDetails;

    private OffsetDateTime deviceCreatedAt;
    private OffsetDateTime lastSeen;
    private OffsetDateTime expiresAt;
    private OffsetDateTime syncedAt;
}
