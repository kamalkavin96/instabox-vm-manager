package com.kamalkavin96.backend.instabox.ports.cleanup;

import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;

public final class PortCleanupIdentities {
    private PortCleanupIdentities() {}

    public static PortCleanupPolicy.Identity local(InstaboxPortsEntity port) {
        return new PortCleanupPolicy.Identity(port.getMachineId(), port.getPortId(), port.getPortNumber(),
                port.getPortName(), port.getUrl(), port.getProtocol(), port.getAccess(),
                port.getCreatedAt() == null ? null : port.getCreatedAt().toInstant());
    }
    public static PortCleanupPolicy.Identity remote(String machineId, Port port) {
        return new PortCleanupPolicy.Identity(machineId, port.portId(), port.portNumber(), port.portName(),
                port.url(), port.protocol(), port.access(),
                port.createdAt() == null ? null : port.createdAt().toInstant());
    }
}
