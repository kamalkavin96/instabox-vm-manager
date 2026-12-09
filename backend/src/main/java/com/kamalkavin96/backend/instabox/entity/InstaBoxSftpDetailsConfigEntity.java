package com.kamalkavin96.backend.instabox.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "instabox_sftp_configs_details")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class InstaBoxSftpDetailsConfigEntity {

    // ###################################################
    // Identity
    // ###################################################

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token_id", nullable = false, unique = true, length = 100)
    private String tokenId;

     @Column(name = "machine_id", nullable = false, length = 100)
    private String machineId;

    @Column(name = "host", nullable = false, length = 255)
    private String host;

    @Column(name = "port", nullable = false)
    private Integer port = 2222;

    @Column(name = "token_name", length = 255)
    private String tokenName;

    @ToString.Exclude
    @Column(name = "token", nullable = false, columnDefinition = "TEXT")
    private String token;

    @ToString.Exclude
    @Column(name = "command", columnDefinition = "TEXT")
    private String command;

    @ToString.Exclude
    @Column(name = "mosh_command", columnDefinition = "TEXT")
    private String moshCommand;

    @Column(name = "host_key_fingerprint", length = 255)
    private String hostKeyFingerprint;

    @Column(name = "background", nullable = false)
    private Boolean background = false;

    @Column(name = "background_active", nullable = false)
    private Boolean backgroundActive = false;

   
    // ###################################################
    // Configuration Status
    // ###################################################

    @Column(name = "revoked", nullable = false)
    private Boolean revoked = false;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    // ###################################################
    // Audit Columns
    // ###################################################

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // ###################################################
    // Lifecycle Callbacks
    // ###################################################

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}