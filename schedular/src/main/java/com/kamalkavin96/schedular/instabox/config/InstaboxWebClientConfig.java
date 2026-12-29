package com.kamalkavin96.schedular.instabox.config;

import com.kamalkavin96.schedular.instabox.properties.InstaboxApiProperties;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
public class InstaboxWebClientConfig {
    private final String instaboxBaseUrl;

    public InstaboxWebClientConfig(InstaboxApiProperties instaboxApiProperties) {
        this.instaboxBaseUrl = instaboxApiProperties.getBaseUrl();
    }

    @Bean("instaboxRestClient")
    public RestClient instaboxRestClient() {
        // A failed provider must not hold a bulk worker or a row lock indefinitely.
        // JDK HTTP client also supports the existing PATCH rename operation.
        var http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
        var factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(45));
        return RestClient.builder().requestFactory(factory).baseUrl(instaboxBaseUrl)
                .defaultHeader("Accept", "application/json").build();
    }
}
