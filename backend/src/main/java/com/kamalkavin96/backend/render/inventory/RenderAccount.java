package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_accounts")
public class RenderAccount {
    @Id public UUID id=UUID.randomUUID();
    public String name; public String userId; public String email; public boolean enabled=true;
 public Instant createdAt=Instant.now(); public Instant syncedAt; public String syncStatus="PENDING";
}
