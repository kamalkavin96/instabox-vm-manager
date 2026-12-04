package com.kamalkavin96.backend.dto.instabox;

import java.time.Instant;

public record MachinesPortsDto(
        String portId,
        String portName,
        Integer portNumber,
        String machineId,
        String machineName,
        String url,
        String protocol,
        Instant createdAt,
        String access) {

}
