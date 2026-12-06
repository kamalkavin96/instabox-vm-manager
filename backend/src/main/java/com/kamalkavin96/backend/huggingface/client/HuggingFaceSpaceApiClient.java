package com.kamalkavin96.backend.huggingface.client;

import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceRuntimeResponseDto;

import tools.jackson.databind.JsonNode;

@Component
public class HuggingFaceSpaceApiClient {

        private final RestClient restClient;

        public HuggingFaceSpaceApiClient(
                        @Qualifier("huggingFaceRestClient") RestClient restClient) {

                this.restClient = restClient;
        }

        public List<HuggingFaceSpaceResponseDto> getSpaces(
                        String apiKey,
                        String author) {

                return restClient.get()
                                .uri(uriBuilder -> uriBuilder
                                                .path("/api/spaces")
                                                .queryParam("author", author)
                                                .queryParam("full", true)
                                                .build())
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(new ParameterizedTypeReference<List<HuggingFaceSpaceResponseDto>>() {
                                });
        }

        public HuggingFaceSpaceResponseDto getSpace(
                        String apiKey,
                        String owner,
                        String spaceName) {

                return restClient.get()
                                .uri("/api/spaces/{owner}/{spaceName}",
                                                owner, spaceName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(HuggingFaceSpaceResponseDto.class);
        }

        public HuggingFaceSpaceRuntimeResponseDto getSpaceRuntime(
                        String apiKey,
                        String owner,
                        String spaceName) {

                return restClient.get()
                                .uri("/api/spaces/{owner}/{spaceName}/runtime",
                                                owner, spaceName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(HuggingFaceSpaceRuntimeResponseDto.class);
        }

        public JsonNode getSpaceDetails(
                        String apiKey,
                        String owner,
                        String spaceName) {

                return restClient.get()
                                .uri("/api/spaces/{owner}/{spaceName}",
                                                owner, spaceName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(JsonNode.class);
        }

        public JsonNode getSpaceRuntimeDetails(
                        String apiKey,
                        String owner,
                        String spaceName) {

                return restClient.get()
                                .uri("/api/spaces/{owner}/{spaceName}/runtime",
                                                owner, spaceName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(JsonNode.class);
        }
}