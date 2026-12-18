package com.kamalkavin96.backend.instabox.dto.response.sftp;

import java.time.Instant;

public record InstaBoxSftpConnectionResponse(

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
