package com.kamalkavin96.backend.tailscale.entity;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.kamalkavin96.backend.tailscale.enums.TailscaleAuthenticationType;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
    name = "tailscale_accounts",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_tailscale_tailnet",
            columnNames = "tailnet"
        )
    }
)
public class TailscaleAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "account_name",
        nullable = false,
        length = 255
    )
    private String accountName;

    @Column(
        name = "tailnet",
        nullable = false,
        length = 255,
        updatable = false
    )
    private String tailnet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TailscaleAuthenticationType authenticationType;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedApiToken;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedOAuthClientId;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String encryptedOAuthClientSecret;

    @Column(nullable = false)
    private boolean credentialsVerified;

    @Column(nullable = false)
    private Integer deviceCount = 0;

    private OffsetDateTime verifiedAt;

    private OffsetDateTime tokenExpiresAt;

    private OffsetDateTime syncedAt;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    @Version
    private Long version;
}