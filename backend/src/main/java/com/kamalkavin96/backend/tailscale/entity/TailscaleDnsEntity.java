package com.kamalkavin96.backend.tailscale.entity;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
    name = "tailscale_dns_configs",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_tailscale_dns_account",
            columnNames = "account_id"
        )
    }
)
public class TailscaleDnsEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "tailnet", nullable = false)
    private String tailnet;

    @Column(name = "magic_dns_enabled")
    private Boolean magicDnsEnabled;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "global_nameservers",
        columnDefinition = "jsonb"
    )
    private List<String> nameservers;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "search_domains",
        columnDefinition = "jsonb"
    )
    private List<String> searchPaths;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "split_dns",
        columnDefinition = "jsonb"
    )
    private Map<String, List<String>> splitDns;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "dns_preferences",
        columnDefinition = "jsonb"
    )
    private Map<String, Object> preferences;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;

    @Version
    private Long version;
}