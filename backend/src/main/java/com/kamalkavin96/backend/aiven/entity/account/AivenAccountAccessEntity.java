package com.kamalkavin96.backend.aiven.entity.account;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
        name = "aiven_account_access",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_credential_account",
                        columnNames = {
                                "credential_id",
                                "account_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_aiven_access_account",
                        columnList = "account_id"
                )
        }
)
public class AivenAccountAccessEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "credential_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenCredentialEntity credential;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenAccountEntity account;

    @Column(length = 100)
    private String accessSource;

    private Boolean accountMember;

    private Boolean accountOwner;

    @Column(nullable = false)
    private boolean accessible = true;

    private Instant lastSeenAt;

    private Instant syncedAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @Version
    private Long version;

    @PrePersist
    protected void onCreate() {

        Instant now = Instant.now();

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {

        updatedAt = Instant.now();
    }
}