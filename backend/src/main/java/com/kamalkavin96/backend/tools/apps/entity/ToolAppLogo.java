package com.kamalkavin96.backend.tools.apps.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Separate from catalog metadata to keep list and dashboard reads lightweight. */
@Entity
@Table(name="tool_app_logos")
public class ToolAppLogo {
    @Id @Column(name="app_id") public UUID appId;
    @Column(name="logo_version",nullable=false) public UUID logoVersion;
    @Column(name="png_base64",nullable=false,columnDefinition="text") public String pngBase64;
    @Column(name="updated_at",nullable=false) public Instant updatedAt=Instant.now();
}
