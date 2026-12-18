package com.kamalkavin96.backend.ssh.properties;

import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@Component
@ConfigurationProperties(prefix = "ssh.sftp")
public class SshSftpProperties {
    private boolean enabled = true;
    @Min(2) private int maxConcurrentChannels = 10;
    @Min(2) private int maxChannelsPerVm = 3;
    @Min(1) private int maxConcurrentTransfers = 8;
    @Min(1) private int maxTransfersPerVm = 2;
    @Min(1) private int maxCachedMachines = 32;
    @Min(1000) private long idleTimeoutMs = 120000;
    @Min(1000) private long cleanupIntervalMs = 30000;
}
