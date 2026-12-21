package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_sync_runs",indexes={@Index(columnList="status,started_at"),@Index(columnList="target_id,started_at")})
public class RenderSyncRun {
    @Id public UUID id=UUID.randomUUID();
    public String scope; @Column(name="target_id") public UUID targetId; public String status="QUEUED";
 public int created; public int updated; public int unchanged; public int unavailable; public int failed;
 @Column(columnDefinition="text") public String messages=""; @Column(name="started_at") public Instant startedAt=Instant.now(); public Instant completedAt;
}
