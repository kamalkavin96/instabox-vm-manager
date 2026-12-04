package com.kamalkavin96.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class WebClientConfig {

    private final String instaboxBaseUrl;
    private final String cloudflareBaseUrl;
    private final String huggingfaceBaseUrl;

    public WebClientConfig(
            @Value("${instabox.api.base-url}") String instaboxBaseUrl,
            @Value("${cloudflare.api.base-url}") String cloudflareBaseUrl,
            @Value("${huggingface.api.base-url}") String huggingfaceBaseUrl) {

        this.instaboxBaseUrl = instaboxBaseUrl;
        this.cloudflareBaseUrl = cloudflareBaseUrl;
        this.huggingfaceBaseUrl = huggingfaceBaseUrl;
    }

    @Bean("instaboxRestClient")
    public RestClient instaboxRestClient() {
        return RestClient.builder()
                .baseUrl(instaboxBaseUrl)
                .defaultHeader("Accept", "application/json")
                .build();
    }

    @Bean("cloudflareRestClient")
    public RestClient cloudflareRestClient() {
        return RestClient.builder()
                .baseUrl(cloudflareBaseUrl)
                .defaultHeader("Accept", "application/json")
                .build();
    }

    @Bean("huggingfaceRestClient")
    public RestClient huggingfaceRestClient() {
        return RestClient.builder()
                .baseUrl(huggingfaceBaseUrl)
                .defaultHeader("Accept", "application/json")
                .build();
    }
}
