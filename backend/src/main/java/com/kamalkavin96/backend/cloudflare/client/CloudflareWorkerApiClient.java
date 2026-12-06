package com.kamalkavin96.backend.cloudflare.client;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.cloudflare.dto.common.CloudflareApiResponse;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import tools.jackson.databind.JsonNode;

@Component
public class CloudflareWorkerApiClient {

    private static final String BASE_PATH =
            "/accounts/{accountId}/workers/workers";

    private static final int PAGE_SIZE = 100;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public CloudflareWorkerApiClient(

            @Qualifier("cloudflareRestClient")
            RestClient restClient

    ) {
        this.restClient = restClient;
    }

    // --------------------------------------------------
    // Get all Workers with pagination
    // --------------------------------------------------

    public List<JsonNode> getWorkers(
            String accountId,
            String apiToken) {

        List<JsonNode> workers = new ArrayList<>();

        Set<String> workerIds = new HashSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {

            int currentPage = page;

            CloudflareApiResponse<List<JsonNode>> response =
                    restClient.get()

                            .uri(builder -> builder

                                    .path(BASE_PATH)

                                    .queryParam("page", currentPage)

                                    .queryParam("per_page", PAGE_SIZE)

                                    .queryParam("order_by", "created_on")

                                    .queryParam("order", "asc")

                                    .build(accountId)
                            )

                            .headers(headers ->
                                    headers.setBearerAuth(apiToken))

                            .retrieve()

                            .body(
                                    new ParameterizedTypeReference<
                                            CloudflareApiResponse<
                                                    List<JsonNode>>>() {
                                    }
                            );

            List<JsonNode> result = extractResult(response);

            for (JsonNode worker : result) {

                if (worker == null || !worker.isObject()) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid Worker inventory item"
                    );
                }

                String workerId =
                        worker.path("id").asText("");

                if (workerId.isBlank()
                        || !workerIds.add(workerId)) {

                    throw new CloudflareApiException(
                            502,
                            "Missing or duplicate Worker identifier"
                    );
                }

                workers.add(worker);
            }

            CloudflareApiResponse.ResultInfo info =
                    response.resultInfo();

            if (info != null && info.totalCount() != null) {

                if (workers.size() > info.totalCount()) {

                    throw new CloudflareApiException(
                            502,
                            "Worker inventory count changed"
                    );
                }

                if (workers.size() == info.totalCount()) {
                    return workers;
                }

                if (result.isEmpty()) {

                    throw new CloudflareApiException(
                            502,
                            "Incomplete Worker inventory"
                    );
                }

                continue;
            }

            if (info != null && info.totalPages() != null) {

                if (page >= info.totalPages()) {
                    return workers;
                }

                if (result.isEmpty()) {

                    throw new CloudflareApiException(
                            502,
                            "Incomplete Worker inventory"
                    );
                }

                continue;
            }

            int effectivePageSize =
                    info != null
                            && info.perPage() != null
                            && info.perPage() > 0
                            ? info.perPage()
                            : PAGE_SIZE;

            if (result.size() < effectivePageSize) {
                return workers;
            }
        }

        throw new CloudflareApiException(
                502,
                "Worker pagination limit exceeded"
        );
    }

    // --------------------------------------------------
    // Get Worker
    // --------------------------------------------------

    public JsonNode getWorker(

            String accountId,

            String workerId,

            String apiToken

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                BASE_PATH + "/{workerId}",
                                accountId,
                                workerId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Create Worker
    // --------------------------------------------------

    public JsonNode createWorker(

            String accountId,

            String apiToken,

            Map<String, Object> request

    ) {

        return extractResult(

                restClient.post()

                        .uri(BASE_PATH, accountId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Update Worker
    // --------------------------------------------------

    public JsonNode updateWorker(

            String accountId,

            String workerId,

            String apiToken,

            Map<String, Object> request

    ) {

        return extractResult(

                restClient.patch()

                        .uri(
                                BASE_PATH + "/{workerId}",
                                accountId,
                                workerId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Delete Worker
    // --------------------------------------------------

    public void deleteWorker(

            String accountId,

            String workerId,

            String apiToken

    ) {

        CloudflareApiResponse<JsonNode> response =
                restClient.delete()

                        .uri(
                                BASE_PATH + "/{workerId}",
                                accountId,
                                workerId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        validateSuccess(response);
    }

    // --------------------------------------------------
    // Response validation
    // --------------------------------------------------

    private void validateSuccess(
            CloudflareApiResponse<?> response) {

        if (response == null
                || !Boolean.TRUE.equals(response.success())) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Worker API request failed"
            );
        }
    }

    private <T> T extractResult(
            CloudflareApiResponse<T> response) {

        validateSuccess(response);

        if (response.result() == null) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Worker result is missing"
            );
        }

        return response.result();
    }
}