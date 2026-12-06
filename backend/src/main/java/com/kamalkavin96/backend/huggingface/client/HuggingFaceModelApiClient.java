package com.kamalkavin96.backend.huggingface.client;

import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.response.model.HuggingFaceModelResponseDto;

@Component
public class HuggingFaceModelApiClient {

    private final RestClient restClient;

    public HuggingFaceModelApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public List<HuggingFaceModelResponseDto> getModels(
            String apiKey,
            String search,
            String author,
            Integer limit) {

        return restClient.get()
                .uri(builder -> {

                    builder.path("/api/models");

                    if (search != null && !search.isBlank()) {
                        builder.queryParam("search", search);
                    }

                    if (author != null && !author.isBlank()) {
                        builder.queryParam("author", author);
                    }

                    if (limit != null) {
                        builder.queryParam("limit", limit);
                    }

                    return builder.build();
                })
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<HuggingFaceModelResponseDto>>() {});
    }

    public HuggingFaceModelResponseDto getModel(
            String apiKey,
            String owner,
            String modelName) {

        return restClient.get()
                .uri("/api/models/{owner}/{modelName}",
                        owner, modelName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(HuggingFaceModelResponseDto.class);
    }

    public List<HuggingFaceModelResponseDto> getTrendingModels(
            String apiKey,
            int limit) {

        return restClient.get()
                .uri(builder -> builder
                        .path("/api/models")
                        .queryParam("sort", "trendingScore")
                        .queryParam("direction", -1)
                        .queryParam("limit", limit)
                        .build())
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<HuggingFaceModelResponseDto>>() {});
    }
}