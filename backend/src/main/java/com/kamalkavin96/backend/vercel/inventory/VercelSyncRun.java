package com.kamalkavin96.backend.vercel.inventory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="vercel_sync_runs", indexes=@Index(columnList="started_at"))
public class VercelSyncRun {
    @Id public UUID id=UUID.randomUUID();
    public UUID targetId;
    public String targetLabel;
    public String status="QUEUED";
    public int total;
    public int completed;
    public int created;
    public int updated;
    public int missing;
    public int failed;
    @Column(length=1000) public String message;
    @Column(name="started_at") public Instant startedAt=Instant.now();
    public Instant completedAt;
}
