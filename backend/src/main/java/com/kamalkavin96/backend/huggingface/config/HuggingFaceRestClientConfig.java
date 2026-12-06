package com.kamalkavin96.backend.huggingface.config;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.exception.HuggingFaceApiException;
import com.kamalkavin96.backend.huggingface.properties.HuggingFaceApiProperties;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class HuggingFaceRestClientConfig {

    private final HuggingFaceApiProperties properties;

    @Bean("huggingFaceRestClient")
    public RestClient huggingFaceRestClient() {

        return createRestClient(properties.getBaseUrl());
    }

    @Bean("huggingFaceInferenceRestClient")
    public RestClient huggingFaceInferenceRestClient() {

        return createRestClient(properties.getInferenceBaseUrl());
    }

    private RestClient createRestClient(String baseUrl) {

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(properties.getConnectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(properties.getReadTimeout());

        return RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .defaultHeader(
                        HttpHeaders.ACCEPT,
                        MediaType.APPLICATION_JSON_VALUE)
                .defaultStatusHandler(
                        HttpStatusCode::isError,
                        (request, response) -> {

                            String body = new String(
                                    response.getBody().readAllBytes(),
                                    StandardCharsets.UTF_8);

                            throw new HuggingFaceApiException(
                                    response.getStatusCode().value(),
                                    body);
                        })
                .build();
    }
}