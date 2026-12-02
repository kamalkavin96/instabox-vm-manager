package com.kamalkavin96.backend.ssh.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import jakarta.validation.constraints.Min;

@Component
@Getter
@Setter
@ConfigurationProperties(prefix = "ssh")
public class SshManagerProperties {

    @Min(1)
    private int maxConcurrentConnects = 50;

    @Min(1)
    private int maxConcurrentCommands = 500;
}
