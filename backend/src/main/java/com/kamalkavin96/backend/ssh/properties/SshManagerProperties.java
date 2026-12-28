package com.kamalkavin96.backend.ssh.properties;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "ssh")
public class SshManagerProperties {
    private boolean enabled = true;
    private boolean allowInsecureHostKey = false;

    @Min(1)
    private int maxConnections = 500;

    @Min(1)
    private int maxConcurrentConnects = 10;

    /** Maximum simultaneously active Instabox SSH transports, not idle machines. */
    @Min(1)
    private int maxActiveOnDemandSessions = 30;

    @Min(1)
    private int maxConcurrentCommands = 30;

    @Min(1)
    private int maxConcurrentCommandsPerVm = 3;

    @Min(1)
    private int eventHistoryLimit = 50;

    @Valid
    private Retry retry = new Retry();

    @Valid
    private Command command = new Command();

    @Valid
    private Shutdown shutdown = new Shutdown();

    @Getter
    @Setter
    public static class Retry {
        private boolean enabled = true;

        @Min(1000)
        private long scanIntervalMs = 5000;
    }

    @Getter
    @Setter
    public static class Command {
        @Min(1000)
        private long queueTimeoutMs = 10000;

        @Min(1000)
        private int maxTimeoutMs = 300000;

        @Min(1024)
        private int maxOutputBytes = 5242880;
    }

    @Getter
    @Setter
    public static class Shutdown {
        @Min(1000)
        private long timeoutMs = 10000;
    }
}
