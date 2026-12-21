package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_webhook_events")
public class RenderWebhookInbox {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,unique=true) public String deliveryKey;
 @Column(name="owner_id") public String ownerId; public String eventId; public UUID runId; public String status="QUEUED"; public int attempts;
 public Instant receivedAt=Instant.now(); public Instant processedAt;
}
