package com.kamalkavin96.backend.instabox.dto.response.port;

import java.time.Instant;

public record InstaboxPortsResponseDto(

        String portId,
        String portName,
        Integer portNumber,
        String machineId,
        String machineName,
        String url,
        String protocol,
        Instant createdAt,
        String access
    ) {}
