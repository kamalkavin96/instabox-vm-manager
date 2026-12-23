package com.kamalkavin96.backend.vercel.inventory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="vercel_resources",
    uniqueConstraints=@UniqueConstraint(columnNames={"account_id","parent_id","kind","remote_id"}),
    indexes={@Index(columnList="account_id,kind"),@Index(columnList="parent_id,kind"),@Index(columnList="team_id"),@Index(columnList="project_id")})
public class VercelResource {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="account_id",nullable=false) public UUID accountId;
    @Column(name="parent_id",nullable=false) public UUID parentId;
    @Column(name="team_id",nullable=false) public String teamId;
    @Column(name="project_id") public String projectId;
    @Enumerated(EnumType.STRING) @Column(nullable=false) public VercelKind kind;
    @Column(name="remote_id",nullable=false,length=512) public String remoteId;
    @Column(nullable=false,length=512) public String name;
    public String status;
    public String type;
    public String url;
    public String slug;
    public String target;
    public String region;
    public String parentName;
    public String accountName;
    @Column(columnDefinition="text") public String detail="{}";
    public Instant remoteCreatedAt;
    public Instant syncedAt;
    public String syncStatus="SYNCED";
}
