package com.kamalkavin96.backend.instabox.config;

import com.kamalkavin96.backend.instabox.properties.InstaboxApiProperties;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class InstaboxWebClientConfig {
    private final String instaboxBaseUrl;

    public InstaboxWebClientConfig(InstaboxApiProperties instaboxApiProperties) {
        this.instaboxBaseUrl = instaboxApiProperties.getBaseUrl();
    }

    @Bean("instaboxRestClient")
    public RestClient instaboxRestClient() {
        return RestClient.builder().baseUrl(instaboxBaseUrl).defaultHeader("Accept", "application/json").build();
    }
}
