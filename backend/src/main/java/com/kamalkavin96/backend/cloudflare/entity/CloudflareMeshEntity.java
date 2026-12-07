package com.kamalkavin96.backend.cloudflare.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(
        name = "cloudflare_mesh_nodes",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_cloudflare_mesh_account_node",
                        columnNames = {
                                "account_id",
                                "node_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_cloudflare_mesh_account",
                        columnList = "account_id"
                )
        }
)
public class CloudflareMeshEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "node_id", nullable = false)
    private String nodeId;

    @Column(nullable = false)
    private String name;

    private String status;

    @Column(name = "tunnel_type")
    private String tunnelType;

    @Column(name = "node_created_at")
    private OffsetDateTime nodeCreatedAt;

    @Column(name = "node_deleted_at")
    private OffsetDateTime nodeDeletedAt;

    @Column(name = "connections_active_at")
    private OffsetDateTime connectionsActiveAt;

    @Column(name = "connections_inactive_at")
    private OffsetDateTime connectionsInactiveAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "node_details",
            columnDefinition = "jsonb"
    )
    private Map<String, Object> nodeDetails;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}