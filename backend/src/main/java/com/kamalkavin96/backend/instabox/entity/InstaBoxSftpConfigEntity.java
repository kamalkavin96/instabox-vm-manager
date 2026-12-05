package com.kamalkavin96.backend.instabox.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Lob;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(
        name = "instabox_sftp_configs",
        indexes = {
                @Index(name = "idx_ib_sftp_machine_id", columnList = "machine_id", unique = true)
        }
)
@Data 
@AllArgsConstructor 
@NoArgsConstructor 
public class InstaBoxSftpConfigEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "machine_id", nullable = false, unique = true, length = 100)
    private String machineId;

    @Column(name = "host", nullable = false, length = 255)
    private String host;

    @Column(name = "port", nullable = false)
    private Integer port = 2222;

    @Column(name = "username", nullable = false, length = 160)
    private String username;

    @Lob
    @Column(name = "secret_key_ciphertext")
    private String secretKeyCiphertext;

    @Column(name = "last_connected_at")
    private Instant lastConnectedAt;

    @Column(name = "last_connection_status", length = 32)
    private String lastConnectionStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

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