package com.kamalkavin96.backend.vercel.inventory;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

@Entity
@Table(name="vercel_credentials")
public class VercelCredential {
    @Id public UUID accountId;
    @Column(nullable=false,columnDefinition="text") public String encryptedToken;
    public Instant updatedAt=Instant.now();
}
