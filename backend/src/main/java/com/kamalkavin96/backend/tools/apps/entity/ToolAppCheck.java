package com.kamalkavin96.backend.tools.apps.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="tool_app_checks",indexes={
    @Index(name="idx_tool_checks_app_time",columnList="app_id,check_generation,checked_at"),
    @Index(name="idx_tool_checks_retention",columnList="checked_at")
})
public class ToolAppCheck {
    @Id public UUID id=UUID.randomUUID();
    @Column(name="app_id",nullable=false) public UUID appId;
    @Column(name="check_generation",nullable=false) public UUID checkGeneration;
    @Column(name="checked_at",nullable=false) public Instant checkedAt;
    @Column(nullable=false,length=16) public String status;
    public Integer httpStatus;
    @Column(nullable=false) public long latencyMs;
    @Column(nullable=false,length=160) public String message;
}
