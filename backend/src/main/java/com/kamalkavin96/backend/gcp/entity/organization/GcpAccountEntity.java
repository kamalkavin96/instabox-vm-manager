package com.kamalkavin96.backend.gcp.entity.organization;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(
        name = "gcp_accounts",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_gcp_account_email",
                        columnNames = "client_email"
                )
        }
)
public class GcpAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String accountName;

    @Column(name = "client_email", nullable = false)
    private String clientEmail;

    @Column(nullable = false)
    private String homeProjectId;

    private String privateKeyId;

    @JsonIgnore
    @Column(nullable = false, columnDefinition = "TEXT")
    private String encryptedCredentials;

    @Column(nullable = false)
    private boolean credentialsVerified;

    private Integer organizationCount = 0;

    private OffsetDateTime verifiedAt;

    private OffsetDateTime syncedAt;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    @Version
    private Long version;
}