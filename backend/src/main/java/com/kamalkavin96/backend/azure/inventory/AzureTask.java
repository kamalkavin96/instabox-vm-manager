package com.kamalkavin96.backend.azure.inventory;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="azure_manager_tasks",indexes={@Index(columnList="started_at"),@Index(columnList="status,next_poll")})
public class AzureTask {
    @Id public UUID id=UUID.randomUUID();
    public UUID accountId;
    public UUID nodeId;
    @Column(nullable=false,length=24) public String kind;
    @Column(nullable=false,length=100) public String action;
    @Column(nullable=false,length=32) public String status="QUEUED";
    @Column(name="started_at",nullable=false) public Instant startedAt=Instant.now();
    public Instant completedAt;
    @Column(name="next_poll") public Instant nextPoll;
    @Column(nullable=false) public int total;
    @Column(nullable=false) public int completed;
    @Column(nullable=false) public int failed;
    @Column(columnDefinition="text") public String message;
    @com.fasterxml.jackson.annotation.JsonIgnore @Column(columnDefinition="text") public String pollUrl;
    @com.fasterxml.jackson.annotation.JsonIgnore public boolean asyncStatus;
    @Column(nullable=false) public int pollFailures;
    public boolean isResultAvailable(){return "REMOTE".equals(kind)&&pollUrl!=null&&completedAt!=null;}
}
