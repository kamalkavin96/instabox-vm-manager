package com.kamalkavin96.backend.huggingface.client;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class HuggingFaceStorageApiClient {

        private final RestClient restClient;
        private final ObjectMapper objectMapper;

        public HuggingFaceStorageApiClient(
                        @Qualifier("huggingFaceRestClient") RestClient restClient,
                        ObjectMapper objectMapper) {

                this.restClient = restClient;
                this.objectMapper = objectMapper;
        }

        public HuggingFaceBucketResponseDto getBucket(
                        String apiKey,
                        String owner,
                        String bucketName) {

                return restClient.get()
                                .uri("/api/buckets/{owner}/{bucketName}", owner, bucketName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(HuggingFaceBucketResponseDto.class);
        }

        public HuggingFaceBucketResponseDto getBucketsList(String apiKey) {

                return restClient.get()
                                .uri("/api/buckets/me")
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(HuggingFaceBucketResponseDto.class);
        }

        public List<HuggingFaceBucketFileResponseDto> getFiles(
                        String apiKey,
                        String owner,
                        String bucketName,
                        boolean recursive) {

                return restClient.get()
                                .uri(builder -> builder
                                                .path("/api/buckets/{owner}/{bucketName}/tree")
                                                .queryParam("recursive", recursive)
                                                .build(owner, bucketName))
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .retrieve()
                                .body(new ParameterizedTypeReference<List<HuggingFaceBucketFileResponseDto>>() {
                                });
        }

        public JsonNode deleteFile(
                        String apiKey,
                        String owner,
                        String bucketName,
                        String path) {

                return deleteFiles(
                                apiKey,
                                owner,
                                bucketName,
                                List.of(path));
        }

        public JsonNode deleteFiles(
                        String apiKey,
                        String owner,
                        String bucketName,
                        List<String> paths) {

                String ndjson = paths.stream()
                                .map(path -> Map.of(
                                                "type", "deleteFile",
                                                "path", path))
                                .map(objectMapper::writeValueAsString)
                                .collect(Collectors.joining("\n", "", "\n"));

                return restClient.post()
                                .uri("/api/buckets/{owner}/{bucketName}/batch",
                                                owner, bucketName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .contentType(
                                                MediaType.parseMediaType("application/x-ndjson"))
                                .body(ndjson)
                                .retrieve()
                                .body(JsonNode.class);
        }

        public JsonNode updateFileMetadata(
                        String apiKey,
                        String owner,
                        String bucketName,
                        String path,
                        String contentType) {

                String ndjson = objectMapper.writeValueAsString(
                                Map.of(
                                                "type", "updateMetadata",
                                                "path", path,
                                                "contentType", contentType))
                                + "\n";

                return restClient.post()
                                .uri("/api/buckets/{owner}/{bucketName}/batch",
                                                owner, bucketName)
                                .headers(headers -> headers.setBearerAuth(apiKey))
                                .contentType(
                                                MediaType.parseMediaType("application/x-ndjson"))
                                .body(ndjson)
                                .retrieve()
                                .body(JsonNode.class);
        }
}