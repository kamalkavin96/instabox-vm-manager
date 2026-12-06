package com.kamalkavin96.backend.huggingface.client;

import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.response.dataset.HuggingFaceDatasetResponseDto;

@Component
public class HuggingFaceDatasetApiClient {

    private final RestClient restClient;

    public HuggingFaceDatasetApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public List<HuggingFaceDatasetResponseDto> getDatasets(
            String apiKey,
            String author,
            String search,
            Integer limit) {

        return restClient.get()
                .uri(builder -> {

                    builder.path("/api/datasets");

                    if (author != null && !author.isBlank()) {
                        builder.queryParam("author", author);
                    }

                    if (search != null && !search.isBlank()) {
                        builder.queryParam("search", search);
                    }

                    if (limit != null) {
                        builder.queryParam("limit", limit);
                    }

                    return builder.build();
                })
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<HuggingFaceDatasetResponseDto>>() {});
    }

    public HuggingFaceDatasetResponseDto getDataset(
            String apiKey,
            String owner,
            String datasetName) {

        return restClient.get()
                .uri("/api/datasets/{owner}/{datasetName}",
                        owner, datasetName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(HuggingFaceDatasetResponseDto.class);
    }
}