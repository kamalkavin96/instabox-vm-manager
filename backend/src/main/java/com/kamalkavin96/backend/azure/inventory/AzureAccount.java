package com.kamalkavin96.backend.azure.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="azure_manager_accounts",uniqueConstraints=@UniqueConstraint(columnNames={"tenant_id","client_id"}))
public class AzureAccount {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,length=180) public String name;
    @Column(name="tenant_id",nullable=false,length=36) public String tenantId;
    @Column(name="client_id",nullable=false,length=36) public String clientId;
    @com.fasterxml.jackson.annotation.JsonIgnore @Column(nullable=false,columnDefinition="text") public String encryptedSecret;
    @Column(nullable=false) public Instant createdAt=Instant.now();
    public Instant verifiedAt;
    public Instant syncedAt;
    @Column(nullable=false,length=32) public String syncStatus="PENDING";
    @Column(columnDefinition="text") public String syncMessage;
}
