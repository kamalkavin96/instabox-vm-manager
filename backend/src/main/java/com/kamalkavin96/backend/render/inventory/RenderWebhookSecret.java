package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_webhook_secrets")
public class RenderWebhookSecret {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="owner_id",nullable=false,unique=true) public String ownerId;
 @Column(nullable=false,columnDefinition="text") public String encryptedSecret;
}
