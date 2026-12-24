package com.kamalkavin96.backend.hosting.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="hosting_accounts", uniqueConstraints=@UniqueConstraint(columnNames={"provider","aws_account_id"}))
public class HostingAccount {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,length=20) public String provider;
    @Column(nullable=false,length=180) public String name;
    @Column(name="aws_account_id") public Long awsAccountId;
    @Column(nullable=false) public Instant createdAt=Instant.now();
}
