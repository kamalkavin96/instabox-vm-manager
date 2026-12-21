package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_credentials")
public class RenderCredential {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="account_id",nullable=false) public UUID accountId;
 @Column(name="owner_id",nullable=false,unique=true) public String ownerId;
 @Column(nullable=false,columnDefinition="text") public String encryptedKey;
 public String label; public Instant updatedAt=Instant.now();
}
