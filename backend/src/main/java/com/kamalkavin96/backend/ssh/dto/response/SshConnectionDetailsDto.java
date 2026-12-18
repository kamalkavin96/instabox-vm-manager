package com.kamalkavin96.backend.ssh.dto.response;

import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;

import lombok.Builder;

import java.util.Map;
import java.util.Set;

@Builder
public record SshConnectionDetailsDto(

        SshConnectionStatusDto status,
        String description,
        String region,
        String operatingSystem,
        String privateIp,
        String publicIp,
        Set<String> tags,
        Map<String, String> metadata,
        Settings settings
    ) {
        @Builder
        public record Settings(

                SshAuthType authType,
                HostKeyVerificationType hostKeyVerification,
                int connectTimeoutMs,
                int socketTimeoutMs,
                int commandTimeoutMs,
                int keepAliveIntervalSeconds,
                boolean autoReconnect,
                int maxRetryAttempts,
                long initialRetryDelayMs,
                long maxRetryDelayMs,
                boolean persistentShell,
                String terminalType,
                int terminalColumns,
                int terminalRows,
                int maxOutputBytes
            ) {}
}
