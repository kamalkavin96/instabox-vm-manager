package com.kamalkavin96.backend.ssh.model;

public record SshTimeoutConfig(

        int connectTimeoutMs,
        int socketTimeoutMs,
        int commandTimeoutMs,
        int keepAliveIntervalSeconds
    ) {}
