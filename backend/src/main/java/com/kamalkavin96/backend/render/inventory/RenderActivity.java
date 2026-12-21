package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_activity_logs")
public class RenderActivity {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="account_id") public UUID accountId; @Column(name="owner_id") public String ownerId; public String resourceId; public String action;
 public String status; public Instant createdAt=Instant.now();
}
