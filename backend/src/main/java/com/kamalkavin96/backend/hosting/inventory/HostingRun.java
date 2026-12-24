package com.kamalkavin96.backend.hosting.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="hosting_sync_runs",indexes=@Index(columnList="provider,started_at"))
public class HostingRun {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,length=20) public String provider;
    public UUID accountId;
    public UUID scopeId;
    @Column(nullable=false,length=30) public String status="QUEUED";
    @Column(name="started_at",nullable=false) public Instant startedAt=Instant.now();
    public Instant completedAt;
    @Column(nullable=false) public int total;
    @Column(nullable=false) public int completed;
    @Column(nullable=false) public int failed;
    @Column(columnDefinition="text") public String message;
}
