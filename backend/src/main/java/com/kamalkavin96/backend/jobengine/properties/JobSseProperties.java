package com.kamalkavin96.backend.jobengine.properties;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import org.springframework.validation.annotation.Validated;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@Validated
@ConfigurationProperties(prefix = "job-engine.sse")
public class JobSseProperties {

    private boolean enabled = true;

    @NotNull
    private Duration connectionTimeout = Duration.ofMinutes(30);

    @NotNull
    private Duration heartbeatInterval = Duration.ofSeconds(15);

    @NotNull
    private Duration metricsInterval = Duration.ofSeconds(5);

    @NotNull
    private Duration reconnectDelay = Duration.ofSeconds(3);

    @Min(1)
    private int maxConnections = 100;

    @Min(1)
    private int maxConnectionsPerClient = 5;

    @Min(1)
    private int maxPendingEventsPerConnection = 256;

    private boolean metricsEnabled = true;

    private boolean logsEnabled = true;
}