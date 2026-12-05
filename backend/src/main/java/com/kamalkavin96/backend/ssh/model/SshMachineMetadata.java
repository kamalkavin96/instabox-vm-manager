package com.kamalkavin96.backend.ssh.model;

import java.util.Map;
import java.util.Set;

public record SshMachineMetadata(
        String description,
        String provider,
        String organizationId,
        String environment,
        String region,
        String operatingSystem,
        String privateIp,
        String publicIp,
        Set<String> tags,
        Map<String, String> metadata
) {

    public SshMachineMetadata {

        tags = tags == null
                ? Set.of()
                : Set.copyOf(tags);

        metadata = metadata == null
                ? Map.of()
                : Map.copyOf(metadata);
    }

    @Override
    public String toString() {
        return "SshMachineMetadata[REDACTED]";
    }
}