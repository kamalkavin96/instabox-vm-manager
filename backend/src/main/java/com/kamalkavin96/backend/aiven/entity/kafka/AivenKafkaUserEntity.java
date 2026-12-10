package com.kamalkavin96.backend.aiven.entity.kafka;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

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
        name = "aiven_kafka_users",

        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_kafka_user_service_username",
                        columnNames = {
                                "service_id",
                                "username"
                        }
                )
        },

        indexes = {
                @Index(
                        name = "idx_aiven_kafka_username",
                        columnList = "username"
                )
        }
)
public class AivenKafkaUserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(nullable = false, length = 64)
    private String username;

    @Column(length = 100)
    private String userType;

    @Column(length = 100)
    private String passwordEncryptionType;

    private Instant passwordUpdatedAt;

    private Instant expiringCertificateNotValidAfterAt;

    @Column(nullable = false)
    private boolean present = true;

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