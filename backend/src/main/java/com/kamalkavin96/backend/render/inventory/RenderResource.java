package com.kamalkavin96.backend.render.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity
@Table(name="render_resources", uniqueConstraints=@UniqueConstraint(columnNames={"owner_id","kind","remote_id"}), indexes={@Index(columnList="account_id,kind"),@Index(columnList="owner_id,kind"),@Index(columnList="project_id"),@Index(columnList="environment_id")})
public class RenderResource {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="account_id",nullable=false) public UUID accountId;
 @Column(name="owner_id",nullable=false) public String ownerId;
 @Column(nullable=false) public String kind;
 @Column(name="remote_id",nullable=false) public String remoteId;
 @Column(name="project_id") public String projectId; @Column(name="environment_id") public String environmentId; public String serviceId;
 @Column(name="alias_name",length=160) public String aliasName;
 public String name; public String type; public String status; public String region; public String plan; public String runtime;
 @Column(columnDefinition="text") public String detail="{}";
 @Column(columnDefinition="text") public String related="{}";
 public String syncStatus="SYNCED"; public Instant syncedAt=Instant.now();
}
