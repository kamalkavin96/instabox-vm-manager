package com.kamalkavin96.backend.ssh.dto.request;

import com.fasterxml.jackson.annotation.JsonCreator;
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
@NoArgsConstructor(
    onConstructor_ = {
        @JsonCreator(mode = JsonCreator.Mode.DEFAULT)
    }
)
@AllArgsConstructor(
    onConstructor_ = {
        @JsonCreator(mode = JsonCreator.Mode.DISABLED)
    }
)
public class SshConnectionDto {
    @NotBlank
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

    @NotBlank
    private String host;

    @Min(1)
    @Max(65535)
    @Builder.Default
    private int port = 22;

    @NotBlank
    private String username;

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

    @NotNull
    @Builder.Default
    private HostKeyVerificationType hostKeyVerification = HostKeyVerificationType.KNOWN_HOSTS;

    private String knownHostsPath;
    private String hostKeyFingerprint;

    @Min(1000)
    @Builder.Default
    private int connectTimeoutMs = 10000;

    @Min(1000)
    @Builder.Default
    private int socketTimeoutMs = 30000;

    @Min(1000)
    @Builder.Default
    private int commandTimeoutMs = 60000;

    @Min(0)
    @Builder.Default
    private int keepAliveIntervalSeconds = 30;

    @Builder.Default
    private boolean autoReconnect = true;

    @Builder.Default
    private boolean enabled = true;

    @Min(-1)
    @Builder.Default
    private int maxRetryAttempts = -1;

    @Min(1000)
    @Builder.Default
    private long initialRetryDelayMs = 5000;

    @Min(1000)
    @Builder.Default
    private long maxRetryDelayMs = 60000;

    @Builder.Default
    private boolean persistentShell = true;

    @NotBlank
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
    private int maxOutputBytes = 5242880;
}
