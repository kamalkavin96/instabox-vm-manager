package com.kamalkavin96.backend.huggingface.client;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.request.repository.HuggingFaceCreateRepositoryRequestDto;
import com.kamalkavin96.backend.huggingface.dto.request.repository.HuggingFaceRepositoryType;
import com.kamalkavin96.backend.huggingface.dto.response.repository.HuggingFaceRepositoryFileResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.repository.HuggingFaceRepositoryResponseDto;

import tools.jackson.databind.JsonNode;

@Component
public class HuggingFaceRepositoryApiClient {

    private final RestClient restClient;

    public HuggingFaceRepositoryApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public HuggingFaceRepositoryResponseDto createRepository(
            String apiKey,
            HuggingFaceCreateRepositoryRequestDto request) {

        return restClient.post()
                .uri("/api/repos/create")
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(HuggingFaceRepositoryResponseDto.class);
    }

    public void deleteRepository(
            String apiKey,
            String owner,
            String repositoryName,
            HuggingFaceRepositoryType type) {

        restClient.method(HttpMethod.DELETE)
                .uri("/api/repos/delete")
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "name", repositoryName,
                        "organization", owner,
                        "type", type.getType()
                ))
                .retrieve()
                .toBodilessEntity();
    }

    public JsonNode updateVisibility(
            String apiKey,
            String owner,
            String repositoryName,
            HuggingFaceRepositoryType type,
            boolean privateRepository) {

        return restClient.put()
                .uri("/api/{type}/{owner}/{name}/settings",
                        type.getPath(),
                        owner,
                        repositoryName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("private", privateRepository))
                .retrieve()
                .body(JsonNode.class);
    }

    public List<HuggingFaceRepositoryFileResponseDto> getFiles(
            String apiKey,
            String owner,
            String repositoryName,
            HuggingFaceRepositoryType type,
            String revision,
            boolean recursive) {

        return restClient.get()
                .uri(builder -> builder
                        .path("/api/{type}/{owner}/{name}/tree/{revision}")
                        .queryParam("recursive", recursive)
                        .build(
                                type.getPath(),
                                owner,
                                repositoryName,
                                revision
                        ))
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<HuggingFaceRepositoryFileResponseDto>>() {});
    }

    public JsonNode getBranches(
            String apiKey,
            String owner,
            String repositoryName,
            HuggingFaceRepositoryType type) {

        return restClient.get()
                .uri("/api/{type}/{owner}/{name}/refs",
                        type.getPath(),
                        owner,
                        repositoryName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }
}