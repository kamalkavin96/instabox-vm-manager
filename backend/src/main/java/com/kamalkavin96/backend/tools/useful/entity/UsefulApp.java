package com.kamalkavin96.backend.tools.useful.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Local bookmark catalog; intentionally independent of the monitored My Apps inventory. */
@Entity
@Table(name="tool_useful_apps",indexes={
    @Index(name="idx_useful_apps_category",columnList="category"),
    @Index(name="idx_useful_apps_pinned_name",columnList="pinned,name"),
    @Index(name="idx_useful_apps_updated",columnList="updated_at")
})
public class UsefulApp {
    @Id public UUID id=UUID.randomUUID();
    @Column(nullable=false,length=160) public String name;
    @Column(name="app_url",nullable=false,length=2048) public String url;
    @Column(nullable=false,length=64) public String category;
    @Column(nullable=false,length=600) public String tags="";
    @Column(nullable=false,length=500) public String description="";
    @Column(nullable=false) public boolean pinned=false;
    @Column(name="logo_version") public UUID logoVersion;
    @Column(nullable=false) public long revision=0;
    @Column(name="created_at",nullable=false,updatable=false) public Instant createdAt=Instant.now();
    @Column(name="updated_at",nullable=false) public Instant updatedAt=createdAt;
}
