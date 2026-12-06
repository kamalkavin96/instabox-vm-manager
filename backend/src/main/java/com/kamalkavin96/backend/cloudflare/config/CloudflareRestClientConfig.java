package com.kamalkavin96.backend.cloudflare.config;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;
import com.kamalkavin96.backend.cloudflare.properties.CloudflareApiProperties;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class CloudflareRestClientConfig {

    private final CloudflareApiProperties properties;

    @Bean("cloudflareRestClient")
    public RestClient cloudflareRestClient() {

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(properties.getConnectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(properties.getReadTimeout());

        return RestClient.builder()
                .baseUrl(properties.getBaseUrl())
                .requestFactory(requestFactory)
                .defaultHeader("Accept", MediaType.APPLICATION_JSON_VALUE)
                .defaultStatusHandler(
                        HttpStatusCode::isError,
                        (request, response) -> {

                            String responseBody = new String(
                                    response.getBody().readAllBytes(),
                                    StandardCharsets.UTF_8
                            );

                            throw new CloudflareApiException(
                                    response.getStatusCode().value(),
                                    responseBody
                            );
                        }
                )

                .build();
    }
}