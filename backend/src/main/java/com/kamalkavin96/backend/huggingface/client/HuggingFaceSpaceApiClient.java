package com.kamalkavin96.backend.huggingface.client;

import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceRuntimeResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.List;

@Component
public class HuggingFaceSpaceApiClient {
    private final RestClient restClient;
    private final HuggingFaceHubManagementClient hub;
    private final ObjectMapper mapper;

    public HuggingFaceSpaceApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient, HuggingFaceHubManagementClient hub, ObjectMapper mapper
    ) {
        this.restClient = restClient;
        this.hub = hub;
        this.mapper = mapper;
    }

    public List<HuggingFaceSpaceResponseDto> getSpaces(String apiKey, String author) {
        return hub.list(apiKey, "spaces", author).stream()
                .map(node -> mapper.treeToValue(node, HuggingFaceSpaceResponseDto.class)).toList();
    }

    public HuggingFaceSpaceResponseDto getSpace(String apiKey, String owner, String spaceName) {
        return restClient
                .get()
                .uri("/api/spaces/{owner}/{spaceName}", owner, spaceName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(HuggingFaceSpaceResponseDto.class);
    }

    public HuggingFaceSpaceRuntimeResponseDto getSpaceRuntime(String apiKey, String owner, String spaceName) {
        return restClient
                .get()
                .uri("/api/spaces/{owner}/{spaceName}/runtime", owner, spaceName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(HuggingFaceSpaceRuntimeResponseDto.class);
    }

    public JsonNode getSpaceDetails(String apiKey, String owner, String spaceName) {
        return restClient
                .get()
                .uri("/api/spaces/{owner}/{spaceName}", owner, spaceName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode getSpaceRuntimeDetails(String apiKey, String owner, String spaceName) {
        return restClient
                .get()
                .uri("/api/spaces/{owner}/{spaceName}/runtime", owner, spaceName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }
    public JsonNode getSpaceDetailsWithRuntime(String apiKey,String owner,String spaceName) {
        return restClient.get()
                .uri(builder->builder.path("/api/spaces/{owner}/{spaceName}").queryParam("expand[]","runtime").build(owner,spaceName))
                .headers(headers->headers.setBearerAuth(apiKey)).retrieve().body(JsonNode.class);
    }

    public JsonNode getSpaceVolumes(String apiKey,String owner,String spaceName) {
        return restClient.get().uri("/api/spaces/{owner}/{spaceName}/volumes",owner,spaceName)
                .headers(headers->headers.setBearerAuth(apiKey)).retrieve().body(JsonNode.class);
    }
}
