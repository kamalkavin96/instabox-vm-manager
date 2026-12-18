package com.kamalkavin96.backend.tailscale.properties;

import jakarta.validation.constraints.NotBlank;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

@Getter
@Setter
@Component
@Validated
@ConfigurationProperties(prefix = "tailscale.api")
public class TailscaleApiProperties {
    private String baseUrl = "https://api.tailscale.com/api/v2";
    private Duration connectTimeout = Duration.ofSeconds(10);
    private Duration readTimeout = Duration.ofSeconds(60);

    @NotBlank
    private String encryptionKey;
}
