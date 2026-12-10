package com.kamalkavin96.backend.aiven.properties;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Component
@Validated
@ConfigurationProperties(prefix = "aiven.kafka.explorer")
public class AivenKafkaExplorerProperties {

    private boolean enabled = false;

    private boolean publishingEnabled = false;

    @Min(1000)
    @Max(60000)
    private int timeoutMs = 10000;

    @Min(1)
    @Max(1000)
    private int maxMessages = 100;

    @Min(1024)
    @Max(10485760)
    private int maxMessageBytes = 1048576;

    @Min(1)
    @Max(20)
    private int maxConcurrentOperations = 5;
}