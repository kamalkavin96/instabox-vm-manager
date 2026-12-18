package com.kamalkavin96.backend.ssh.dto.response;

import java.time.Instant;

public record SshEventDto(

        Instant at,
        String type,
        String message
    ) {}
