package com.kamalkavin96.schedular.application.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "application_heartbeats")
public class ApplicationHeartbeatEntity {
    @Id
    @Column(name = "application_name", length = 100)
    private String applicationName;

    @Column(name = "last_heartbeat_at", nullable = false,
            columnDefinition = "timestamp with time zone")
    private Instant lastHeartbeatAt;

    protected ApplicationHeartbeatEntity() {}

    public String getApplicationName() { return applicationName; }
    public Instant getLastHeartbeatAt() { return lastHeartbeatAt; }
}
