package com.kamalkavin96.backend.hosting.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="hosting_resources",indexes={@Index(columnList="scope_id,kind"),@Index(columnList="account_id,kind"),@Index(columnList="parent_id,kind")})
public class HostingResource {
    @Id public UUID id;
    @Column(name="account_id",nullable=false) public UUID accountId;
    @Column(name="scope_id",nullable=false) public UUID scopeId;
    @Column(name="parent_id",nullable=false) public UUID parentId;
    @Column(nullable=false,length=40) public String kind;
    @Column(nullable=false,length=500) public String remoteId;
    @Column(nullable=false,length=500) public String name;
    @Column(length=150) public String status;
    @Column(columnDefinition="text",nullable=false) public String detail="{}";
    @Column(nullable=false) public Instant syncedAt=Instant.now();
}
