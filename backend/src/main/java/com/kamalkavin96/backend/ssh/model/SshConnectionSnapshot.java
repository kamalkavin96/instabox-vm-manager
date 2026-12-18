package com.kamalkavin96.backend.ssh.model;

import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;

import java.time.Instant;

public record SshConnectionSnapshot(

        SshConnectionConfig config,
        SshConnectionStatus status,
        boolean connecting,
        boolean shellOpen,
        int retryAttempts,
        String lastError,
        Instant lastErrorAt,
        Instant connectedAt,
        Instant lastDisconnectedAt,
        Instant nextRetryAt
    ) {}
