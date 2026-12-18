package com.kamalkavin96.backend.ssh.dto.response;

public record SshSummaryDto(

        long total,
        long connected,
        long connecting,
        long disconnected,
        long disabled
    ) {}
