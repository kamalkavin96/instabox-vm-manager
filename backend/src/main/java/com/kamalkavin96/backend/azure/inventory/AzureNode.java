package com.kamalkavin96.backend.azure.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="azure_manager_nodes",indexes={
 @Index(columnList="account_id,kind"),@Index(columnList="account_id,subscription_id,kind"),@Index(columnList="group_id,kind"),@Index(columnList="parent_id"),@Index(columnList="category")
})
public class AzureNode {
    @Id public UUID id;
    @Column(name="account_id",nullable=false) public UUID accountId;
    @Column(name="parent_id") public UUID parentId;
    @Column(name="group_id") public UUID groupId;
    @Column(name="subscription_id",nullable=false,length=36) public String subscriptionId;
    @Column(nullable=false,columnDefinition="text") public String remoteId;
    @Column(nullable=false,length=24) public String kind;
    @Column(nullable=false,length=40) public String category;
    @Column(nullable=false,length=500) public String name;
    @Column(length=500) public String resourceType;
    @Column(length=120) public String location;
    @Column(length=120) public String status;
    @Column(length=120) public String sku;
    @Column(nullable=false,length=24) public String availability="PRESENT";
    @Column(nullable=false,columnDefinition="text") public String detail="{}";
    @Column(nullable=false) public Instant syncedAt=Instant.now();
}
