package com.kamalkavin96.backend.cloudflare.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "cloudflare.api")
public class CloudflareApiProperties {
    private String baseUrl = "https://api.cloudflare.com/client/v4";
    private Duration connectTimeout = Duration.ofSeconds(10);
    private Duration readTimeout = Duration.ofSeconds(60);
}
