package com.kamalkavin96.backend.aiven.entity.kafka;

import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import tools.jackson.databind.JsonNode;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "aiven_kafka_topics",

        uniqueConstraints = {
                @UniqueConstraint(name = "uk_aiven_kafka_topic_service_name", columnNames = {
                        "service_id",
                        "topic_name"
                })
        },

        indexes = {
                @Index(name = "idx_aiven_kafka_topic_name", columnList = "topic_name"),
                @Index(name = "idx_aiven_kafka_topic_state", columnList = "state")
        })
public class AivenKafkaTopicEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(name = "topic_name", nullable = false, length = 249)
    private String topicName;

    private Integer partitions;

    private Integer replication;

    @Column(length = 64)
    private String state;

    @Column(length = 64)
    private String cleanupPolicy;

    private Integer minInsyncReplicas;

    private Long retentionBytes;

    private Long retentionHours;

    private Boolean remoteStorageEnabled;

    private Boolean disklessEnabled;

    @Column(length = 100)
    private String ownerUserGroupId;

    @Column(length = 256)
    private String topicDescription;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode tags;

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