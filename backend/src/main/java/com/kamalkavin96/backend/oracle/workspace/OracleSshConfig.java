package com.kamalkavin96.backend.oracle.workspace;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name="oracle_instance_ssh_configs")
public class OracleSshConfig {
    @Id
    @Column(name="instance_db_id")
    private Long instanceDbId;
    @Column(nullable=false, length=128)
    private String username;
    @Column(nullable=false, length=8192)
    private String encryptedPassword;
    @Column(nullable=false, length=128)
    private String fingerprint;
    private int port;
    private boolean privateAddress;
}
