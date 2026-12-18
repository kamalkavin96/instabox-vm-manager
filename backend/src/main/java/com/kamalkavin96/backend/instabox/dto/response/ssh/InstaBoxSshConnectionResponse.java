package com.kamalkavin96.backend.instabox.dto.response.ssh;

import java.time.Instant;

public record InstaBoxSshConnectionResponse(

        Long id,
        String machineId,
        String host,
        Integer port,
        String username,
        boolean hasSecretKey,
        String sshCommand,
        Instant lastConnectedAt,
        String lastConnectionStatus,
        Instant createdAt,
        Instant updatedAt
    ) {}
