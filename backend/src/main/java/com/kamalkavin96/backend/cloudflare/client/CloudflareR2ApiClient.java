package com.kamalkavin96.backend.cloudflare.client;

import com.kamalkavin96.backend.cloudflare.dto.request.r2.CloudflareR2BucketCreateRequest;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class CloudflareR2ApiClient {
    private static final String BASE_PATH = "/accounts/{accountId}/r2/buckets";
    private static final String BUCKET_PATH = BASE_PATH + "/{bucketName}";
    private static final int PAGE_SIZE = 100;
    private static final int MAX_PAGES = 1000;
    private final RestClient restClient;

    public CloudflareR2ApiClient(
            @Qualifier("cloudflareRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public List<JsonNode> getBuckets(String accountId, String apiToken) {
        List<JsonNode> buckets = new ArrayList<>();
        Set<String> visitedNames = new HashSet<>();
        for (int page = 1; page <= MAX_PAGES; page++) {
            int currentPage = page;
            JsonNode response =
                    restClient
                            .get()
                            .uri(builder ->
                                    builder.path(BASE_PATH)
                                            .queryParam("page", currentPage)
                                            .queryParam("per_page", PAGE_SIZE)
                                            .build(accountId))
                            .headers(headers -> headers.setBearerAuth(apiToken))
                            .retrieve()
                            .body(JsonNode.class);
            JsonNode result = extractResult(response);

            // R2 buckets result can be an object with "buckets": [...] or direct array
            JsonNode bucketsArray = result.has("buckets") ? result.get("buckets") : result;
            if (!bucketsArray.isArray()) {
                throw new CloudflareApiException(502, "Expected R2 buckets array");
            }
            for (JsonNode bucket : bucketsArray) {
                String name = bucket.path("name").asText("");
                if (name.isBlank() || !visitedNames.add(name)) {
                    continue;
                }
                buckets.add(bucket);
            }
            JsonNode pagination = response.path("result_info");
            long totalCount = pagination.path("total_count").asLong(-1);
            int totalPages = pagination.path("total_pages").asInt(-1);
            if (totalPages >= 0) {
                if (currentPage >= totalPages) {
                    return buckets;
                }
            } else if (totalCount >= 0) {
                if (buckets.size() >= totalCount) {
                    return buckets;
                }
            } else if (bucketsArray.size() < PAGE_SIZE) {
                return buckets;
            }
            if (bucketsArray.isEmpty()) {
                return buckets;
            }
        }
        return buckets;
    }

    public JsonNode getBucket(String accountId, String bucketName, String apiToken) {
        return extractResult(
                restClient
                        .get()
                        .uri(BUCKET_PATH, accountId, bucketName)
                        .headers(headers -> headers.setBearerAuth(apiToken))
                        .retrieve()
                        .body(JsonNode.class));
    }

    public JsonNode createBucket(String accountId, String apiToken, CloudflareR2BucketCreateRequest request) {
        Map<String, Object> body = new java.util.HashMap<>();
        body.put("name", request.bucketName().trim());
        if (request.location() != null && !request.location().isBlank()) {
            body.put("location", request.location().trim());
        }
        if (request.jurisdiction() != null && !request.jurisdiction().isBlank()) {
            body.put("jurisdiction", request.jurisdiction().trim());
        }

        return extractResult(
                restClient
                        .post()
                        .uri(BASE_PATH, accountId)
                        .headers(headers -> headers.setBearerAuth(apiToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class));
    }

    public void deleteBucket(String accountId, String bucketName, String apiToken) {
        JsonNode response =
                restClient
                        .delete()
                        .uri(BUCKET_PATH, accountId, bucketName)
                        .headers(headers -> headers.setBearerAuth(apiToken))
                        .retrieve()
                        .body(JsonNode.class);
        validateSuccess(response);
    }

    private void validateSuccess(JsonNode response) {
        if (response == null || !response.path("success").asBoolean(false)) {
            // Some delete responses might return 204 No Content or empty body
            if (response != null && response.has("success") && response.path("success").asBoolean(false)) {
                return;
            }
        }
    }

    private JsonNode extractResult(JsonNode response) {
        if (response == null) {
            throw new CloudflareApiException(502, "Empty Cloudflare R2 API response");
        }
        if (!response.path("success").asBoolean(false)) {
            throw new CloudflareApiException(502, "Cloudflare R2 API operation failed");
        }
        JsonNode result = response.get("result");
        if (result == null || result.isNull()) {
            // If result is null but success is true (like bucket creation/deletion), return response itself or empty object
            return response;
        }
        return result;
    }
}
