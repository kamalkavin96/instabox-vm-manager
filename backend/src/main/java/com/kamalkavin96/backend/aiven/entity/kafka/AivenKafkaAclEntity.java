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
@Table(name = "aiven_kafka_acls",

        uniqueConstraints = {
                @UniqueConstraint(name = "uk_aiven_kafka_acl_service_id", columnNames = {
                        "service_id",
                        "acl_id"
                })
        },

        indexes = {
                @Index(name = "idx_aiven_kafka_acl_username", columnList = "username"),
                @Index(name = "idx_aiven_kafka_acl_topic", columnList = "topic"),
                @Index(name = "idx_aiven_kafka_acl_permission", columnList = "permission")
        })
public class AivenKafkaAclEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(name = "acl_id", nullable = false, length = 255)
    private String aclId;

    @Column(nullable = false, length = 64)
    private String username;

    @Column(nullable = false, length = 249)
    private String topic;

    @Column(nullable = false, length = 30)
    private String permission;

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