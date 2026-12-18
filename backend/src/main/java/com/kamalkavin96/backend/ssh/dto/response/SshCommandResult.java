package com.kamalkavin96.backend.ssh.dto.response;

import lombok.Builder;

import java.time.Instant;

@Builder
public record SshCommandResult(

        String vmId,
        String vmName,
        String command,
        String stdout,
        String stderr,
        Integer exitCode,
        boolean success,
        boolean timedOut,
        boolean outputTruncated,
        long executionTimeMs,
        Instant executedAt
    ) {}
