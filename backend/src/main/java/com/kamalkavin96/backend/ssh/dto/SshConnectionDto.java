package com.kamalkavin96.backend.ssh.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;

import jakarta.validation.constraints.*;
import lombok.*;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SshConnectionDto {

    // =========================
    // VM INFORMATION
    // =========================

    @Builder.Default
    private String vmId = UUID.randomUUID().toString();

    @NotBlank
    private String vmName;

    private String description;

    private String provider;

    private String organizationId;

    private String environment;

    private String region;

    private String operatingSystem;

    private String privateIp;

    private String publicIp;

    @Builder.Default
    private Set<String> tags = Set.of();

    @Builder.Default
    private Map<String, String> metadata = Map.of();


    // =========================
    // SSH CONNECTION
    // =========================

    @NotBlank
    private String host;

    @Min(1)
    @Max(65535)
    @Builder.Default
    private int port = 22;

    @NotBlank
    private String username;


    // =========================
    // AUTHENTICATION
    // =========================

    @NotNull
    @Builder.Default
    private SshAuthType authType = SshAuthType.PUBLIC_KEY;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String privateKeyPath;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String privateKeyContent;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String passphrase;


    // =========================
    // HOST KEY VERIFICATION
    // =========================

    @NotNull
    @Builder.Default
    private HostKeyVerificationType hostKeyVerification =
            HostKeyVerificationType.KNOWN_HOSTS;

    private String knownHostsPath;

    private String hostKeyFingerprint;


    // =========================
    // TIMEOUT CONFIGURATION
    // =========================

    @Min(1000)
    @Builder.Default
    private int connectTimeoutMs = 10_000;

    @Min(1000)
    @Builder.Default
    private int socketTimeoutMs = 30_000;

    @Min(1000)
    @Builder.Default
    private int commandTimeoutMs = 60_000;

    @Min(0)
    @Builder.Default
    private int keepAliveIntervalSeconds = 30;


    // =========================
    // RECONNECTION
    // =========================

    @Builder.Default
    private boolean autoReconnect = true;

    @Builder.Default
    private boolean enabled = true;

    // -1 means unlimited retries
    @Min(-1)
    @Builder.Default
    private int maxRetryAttempts = -1;

    @Min(1000)
    @Builder.Default
    private long initialRetryDelayMs = 5_000;

    @Min(1000)
    @Builder.Default
    private long maxRetryDelayMs = 60_000;


    // =========================
    // SHELL CONFIGURATION
    // =========================

    @Builder.Default
    private boolean persistentShell = true;

    @Builder.Default
    private String terminalType = "xterm";

    @Min(1)
    @Builder.Default
    private int terminalColumns = 120;

    @Min(1)
    @Builder.Default
    private int terminalRows = 40;

    @Min(1024)
    @Builder.Default
    private int maxOutputBytes = 5 * 1024 * 1024;

}