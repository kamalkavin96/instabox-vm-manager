package com.kamalkavin96.backend.cloudflare.entity;

import java.time.OffsetDateTime;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "cloudflare_tunnels",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_cf_account_tunnel",
                        columnNames = {
                                "account_id",
                                "tunnel_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_cf_tunnel_account",
                        columnList = "account_id"
                ),
                @Index(
                        name = "idx_cf_tunnel_status",
                        columnList = "status"
                )
        }
)
@Data
@AllArgsConstructor
@NoArgsConstructor
public class CloudflareTunnelEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "tunnel_id", nullable = false)
    private String tunnelId;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "config_source")
    private String configSource;

    @Column(name = "remote_config")
    private Boolean remoteConfig;

    @Column(name = "status")
    private String status;

    @Column(name = "tunnel_type")
    private String tunnelType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "tunnel_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> tunnelDetails;

    @Column(name = "tunnel_created_at")
    private OffsetDateTime tunnelCreatedAt;

    @Column(name = "tunnel_deleted_at")
    private OffsetDateTime tunnelDeletedAt;

    @Column(name = "connections_active_at")
    private OffsetDateTime connectionsActiveAt;

    @Column(name = "connections_inactive_at")
    private OffsetDateTime connectionsInactiveAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}