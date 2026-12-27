package com.kamalkavin96.backend.tools.apps.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Local catalog only: no cloud-provider credentials or foreign entity relationships. */
@Entity
@Table(name="tool_apps", indexes={
    @Index(name="idx_tool_apps_provider",columnList="provider_id"),
    @Index(name="idx_tool_apps_due",columnList="monitor_enabled,next_check_at"),
    @Index(name="idx_tool_apps_favorite",columnList="pinned,name"),
    @Index(name="idx_tool_apps_status",columnList="monitor_enabled,last_status")
})
public class ToolApp {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,length=160) public String name;
    @Column(name="app_url",nullable=false,length=2048) public String url;
    @Column(nullable=false,length=3000) public String description="";
    @Column(name="provider_id",nullable=false,length=80) public String providerId="self-hosted";
    @Column(nullable=false,length=200) public String hostingAccount="";
    @Column(nullable=false,length=240) public String hostingResource="";
    @Column(nullable=false,length=120) public String region="";
    @Column(nullable=false,length=100) public String environment="";
    @Column(nullable=false,length=100) public String category="";
    @Column(nullable=false,length=600) public String tags="";
    @Column(nullable=false) public boolean pinned=false;
    @Column(length=2048) public String docsUrl;
    @Column(length=2048) public String repositoryUrl;
    @Column(length=2048) public String monitoringUrl;
    @Column(length=2048) public String healthUrl;
    @Column(name="monitor_enabled",nullable=false) public boolean monitorEnabled=false;
    @Column(nullable=false) public int checkIntervalSeconds=300;

    @Column(name="last_status",length=16) public String lastStatus;
    public Integer lastHttpStatus;
    public Long lastLatencyMs;
    @Column(length=160) public String lastCheckMessage;
    public Instant lastCheckedAt;
    @Column(name="next_check_at") public Instant nextCheckAt;
    @Column(nullable=false) public UUID checkGeneration=UUID.randomUUID();
    public UUID probeToken;
    public Instant probeLeaseUntil;
    @Column(name="logo_version") public UUID logoVersion;
    @Column(nullable=false) public long revision=0;
    @Column(nullable=false,updatable=false) public Instant createdAt=Instant.now();
    @Column(nullable=false) public Instant updatedAt=createdAt;
}
