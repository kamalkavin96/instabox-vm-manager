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
        name = "aiven_kafka_consumer_groups",

        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_aiven_kafka_group_partition",
                        columnNames = {
                                "service_id",
                                "group_name",
                                "topic_name",
                                "partition_number"
                        }
                )
        },

        indexes = {
                @Index(
                        name = "idx_aiven_kafka_group_name",
                        columnList = "group_name"
                ),
                @Index(
                        name = "idx_aiven_kafka_group_topic",
                        columnList = "topic_name"
                ),
                @Index(
                        name = "idx_aiven_kafka_group_lag",
                        columnList = "consumer_lag"
                )
        }
)
public class AivenKafkaConsumerGroupEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(name = "group_name", nullable = false, length = 512)
    private String groupName;

    @Column(name = "topic_name", nullable = false, length = 249)
    private String topicName;

    @Column(name = "partition_number", nullable = false)
    private Integer partitionNumber;

    private Long committedOffset;

    private Long earliestOffset;

    private Long latestOffset;

    @Column(name = "consumer_lag")
    private Long consumerLag;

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