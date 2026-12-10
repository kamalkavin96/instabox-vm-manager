package com.kamalkavin96.backend.aiven.entity.postgresql;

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
@Table(name = "aiven_postgresql_databases", uniqueConstraints = {
        @UniqueConstraint(name = "uk_aiven_pg_service_database", columnNames = {
                "service_id",
                "database_name"
        })
}, indexes = {
        @Index(name = "idx_aiven_pg_database_name", columnList = "database_name")
})
public class AivenPostgresDatabaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AivenServiceEntity service;

    @Column(name = "database_name", nullable = false, length = 255)
    private String databaseName;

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