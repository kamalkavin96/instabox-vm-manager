package com.kamalkavin96.backend.vercel.inventory;

import jakarta.persistence.*;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "vercel_accounts",
    uniqueConstraints = @UniqueConstraint(
        columnNames = "remote_user_id"
    )
)
public class VercelAccount {

    @Id
    public UUID id = UUID.randomUUID();

    @Column(name = "remote_user_id", nullable = false)
    public String remoteUserId;

    @Column(nullable = false)
    public String name;

    public String username;

    public String email;

    public String defaultTeamId;

    @Column(name = "enabled", nullable = false)
    @ColumnDefault("true")
    public boolean enabled = true;

    @Column(name = "created_at", updatable = false)
    public Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    public Instant updatedAt = Instant.now();

    public Instant syncedAt;

    public String syncStatus = "PENDING";

    @Column(length = 512)
    public String syncMessage;

    @PrePersist
    private void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    private void onUpdate() {
        updatedAt = Instant.now();
    }
}
