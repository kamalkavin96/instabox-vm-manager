package com.kamalkavin96.backend.ssh.dto.response;

import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;

import lombok.Builder;

import java.time.Instant;

@Builder
public record SshConnectionStatusDto(

        String vmId,
        String vmName,
        String host,
        int port,
        String username,
        String provider,
        String environment,
        SshConnectionStatus status,
        boolean connected,
        boolean onDemand,
        boolean availableForRequest,
        boolean connecting,
        boolean shellOpen,
        int retryAttempts,
        String lastError,
        Instant lastErrorAt,
        Instant connectedAt,
        Instant lastDisconnectedAt,
        Instant nextRetryAt
    ) {}
