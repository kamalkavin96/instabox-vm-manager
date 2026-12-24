package com.kamalkavin96.backend.hosting.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="hosting_scopes",uniqueConstraints=@UniqueConstraint(columnNames={"account_id","remote_id"}),indexes=@Index(columnList="account_id"))
public class HostingScope {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="account_id",nullable=false) public UUID accountId;
    @Column(name="remote_id",nullable=false,length=200) public String remoteId;
    @Column(nullable=false,length=180) public String name;
    @com.fasterxml.jackson.annotation.JsonIgnore @Column(columnDefinition="text") public String encryptedToken;
    @Column(nullable=false,length=30) public String syncStatus="PENDING";
    public Instant syncedAt;
    @Column(columnDefinition="text") public String syncMessage;
    @Version public Long version;
}
