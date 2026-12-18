package com.kamalkavin96.backend.huggingface.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "huggingface.api")
public class HuggingFaceApiProperties {
    private String baseUrl = "https://huggingface.co";
    private String inferenceBaseUrl = "https://router.huggingface.co";
    private Duration connectTimeout = Duration.ofSeconds(10);
    private Duration readTimeout = Duration.ofSeconds(120);
}
