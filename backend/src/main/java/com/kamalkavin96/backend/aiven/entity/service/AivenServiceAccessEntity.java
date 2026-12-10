package com.kamalkavin96.backend.aiven.entity.service;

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
@Table(name = "aiven_service_access", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_credential_service", columnNames = {
                "credential_id",
                "service_id"
        })
}, indexes = {
        @Index(name = "idx_aiven_service_access_service", columnList = "service_id")
})
public class AivenServiceAccessEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "credential_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenCredentialEntity credential;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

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