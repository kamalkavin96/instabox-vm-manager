package com.kamalkavin96.backend.aiven.entity.project;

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
        name = "aiven_project_access",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_credential_project",
                        columnNames = {
                                "credential_id",
                                "project_id"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_aiven_project_access_project",
                        columnList = "project_id"
                )
        }
)
public class AivenProjectAccessEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "credential_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenCredentialEntity credential;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenProjectEntity project;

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