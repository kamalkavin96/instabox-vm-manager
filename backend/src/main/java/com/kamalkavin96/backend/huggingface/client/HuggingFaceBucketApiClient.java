package com.kamalkavin96.backend.huggingface.client;

import java.net.URI;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponseDto;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class HuggingFaceBucketApiClient {

    private static final String BASE_URL =
            "https://huggingface.co";

    private static final Pattern NEXT_LINK_PATTERN =
            Pattern.compile(
                    "<([^>]+)>\\s*;[^,]*?\\brel\\s*=\\s*\"?next\"?",
                    Pattern.CASE_INSENSITIVE
            );

    private final RestClient restClient;

    private final ObjectMapper objectMapper;

    public HuggingFaceBucketApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient,
            ObjectMapper objectMapper) {

        this.restClient = restClient;

        this.objectMapper = objectMapper;
    }

    // --------------------------------------------------
    // Get personal buckets - raw JSON
    // --------------------------------------------------

    public List<JsonNode> getBucketsRaw(String apiKey) {

        return getBucketsRaw(apiKey, "me");
    }

    // --------------------------------------------------
    // Get namespace buckets - raw JSON
    // --------------------------------------------------

    public List<JsonNode> getBucketsRaw(
            String apiKey,
            String namespace) {

        URI uri = UriComponentsBuilder
                .fromUriString(BASE_URL)
                .pathSegment(
                        "api",
                        "buckets",
                        namespace
                )
                .build()
                .encode()
                .toUri();

        return getAllPages(apiKey, uri);
    }

    // --------------------------------------------------
    // Get personal buckets - typed DTO
    // --------------------------------------------------

    public List<HuggingFaceBucketResponseDto> getBuckets(
            String apiKey) {

        return getBuckets(apiKey, "me");
    }

    // --------------------------------------------------
    // Get namespace buckets - typed DTO
    // --------------------------------------------------

    public List<HuggingFaceBucketResponseDto> getBuckets(
            String apiKey,
            String namespace) {

        return getBucketsRaw(apiKey, namespace)
                .stream()
                .map(node ->
                        objectMapper.treeToValue(
                                node,
                                HuggingFaceBucketResponseDto.class
                        ))
                .toList();
    }

    // --------------------------------------------------
    // Get individual bucket details - raw JSON
    // --------------------------------------------------

    public JsonNode getBucketDetails(
            String apiKey,
            String owner,
            String bucketName) {

        JsonNode response = restClient.get()
                .uri(
                        "/api/buckets/{owner}/{bucketName}",
                        owner,
                        bucketName
                )
                .headers(headers ->
                        headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);

        if (response == null || !response.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Hugging Face bucket response"
            );
        }

        return response;
    }

    // --------------------------------------------------
    // Get individual bucket - typed DTO
    // --------------------------------------------------

    public HuggingFaceBucketResponseDto getBucket(
            String apiKey,
            String owner,
            String bucketName) {

        JsonNode response = getBucketDetails(
                apiKey,
                owner,
                bucketName
        );

        return objectMapper.treeToValue(
                response,
                HuggingFaceBucketResponseDto.class
        );
    }

    // --------------------------------------------------
    // Get bucket files and directories
    // --------------------------------------------------

    public List<HuggingFaceBucketFileResponseDto> getBucketFiles(
            String apiKey,
            String owner,
            String bucketName,
            String prefix,
            boolean recursive) {

        UriComponentsBuilder builder =
                UriComponentsBuilder
                        .fromUriString(BASE_URL)
                        .pathSegment(
                                "api",
                                "buckets",
                                owner,
                                bucketName,
                                "tree"
                        );

        if (prefix != null && !prefix.isBlank()) {

            for (String segment : prefix.split("/")) {

                if (segment.isBlank()) {
                    continue;
                }

                if (".".equals(segment) || "..".equals(segment)) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid bucket file path"
                    );
                }

                builder.pathSegment(segment);
            }
        }

        URI uri = builder
                .queryParam("recursive", recursive)
                .build()
                .encode()
                .toUri();

        return getAllPages(apiKey, uri)
                .stream()
                .map(node ->
                        objectMapper.treeToValue(
                                node,
                                HuggingFaceBucketFileResponseDto.class
                        ))
                .toList();
    }

    // --------------------------------------------------
    // Common pagination handler
    // --------------------------------------------------

    private List<JsonNode> getAllPages(
            String apiKey,
            URI initialUri) {

        List<JsonNode> results = new ArrayList<>();

        Set<URI> visitedPages = new HashSet<>();

        URI nextUri = initialUri;

        while (nextUri != null) {

            validatePaginationUri(nextUri);

            if (!visitedPages.add(nextUri)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Hugging Face pagination loop detected"
                );
            }

            ResponseEntity<JsonNode> response =
                    restClient.get()
                            .uri(nextUri)
                            .headers(headers ->
                                    headers.setBearerAuth(apiKey))
                            .retrieve()
                            .toEntity(JsonNode.class);

            JsonNode body = response.getBody();

            if (body == null || !body.isArray()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid Hugging Face list response"
                );
            }

            for (JsonNode item : body) {

                if (!item.isObject()) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_GATEWAY,
                            "Invalid Hugging Face list item"
                    );
                }

                results.add(item);
            }

            nextUri = getNextPage(
                    response.getHeaders(),
                    nextUri
            );
        }

        return results;
    }

    // --------------------------------------------------
    // Extract next pagination URL
    // --------------------------------------------------

    private URI getNextPage(
            HttpHeaders headers,
            URI currentUri) {

        List<String> links = headers.get("Link");

        if (links == null || links.isEmpty()) {

            return null;
        }

        for (String link : links) {

            Matcher matcher =
                    NEXT_LINK_PATTERN.matcher(link);

            if (matcher.find()) {

                return currentUri.resolve(
                        matcher.group(1)
                );
            }
        }

        return null;
    }

    // --------------------------------------------------
    // Prevent API token leakage through pagination URLs
    // --------------------------------------------------

    private void validatePaginationUri(URI uri) {

        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !"huggingface.co".equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null
                || (uri.getPort() != -1 && uri.getPort() != 443)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Hugging Face pagination URL"
            );
        }
    }
}