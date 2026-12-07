package com.kamalkavin96.backend.oracle.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "oracle.api")
public class OracleApiProperties {

    private Duration connectTimeout =
            Duration.ofSeconds(10);

    private Duration readTimeout =
            Duration.ofSeconds(60);
}