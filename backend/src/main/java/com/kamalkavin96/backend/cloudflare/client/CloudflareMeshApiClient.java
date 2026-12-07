package com.kamalkavin96.backend.cloudflare.client;

import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;
import com.kamalkavin96.backend.cloudflare.dto.request.mesh.CloudflareMeshCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.request.mesh.CloudflareMeshUpdateRequest;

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
public class CloudflareMeshApiClient {

    private static final String BASE_PATH =
            "/accounts/{accountId}/warp_connector";

    private static final String NODE_PATH =
            BASE_PATH + "/{nodeId}";

    private static final int PAGE_SIZE = 100;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public CloudflareMeshApiClient(

            @Qualifier("cloudflareRestClient")
            RestClient restClient

    ) {

        this.restClient = restClient;
    }

    // GET ALL MESH NODES

    public List<JsonNode> getNodes(

            String accountId,

            String apiToken

    ) {

        List<JsonNode> nodes = new ArrayList<>();

        Set<String> visitedIds = new HashSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {

            int currentPage = page;

            JsonNode response = restClient.get()

                    .uri(builder -> builder

                            .path(BASE_PATH)

                            .queryParam("is_deleted", false)

                            .queryParam("page", currentPage)

                            .queryParam("per_page", PAGE_SIZE)

                            .build(accountId)
                    )

                    .headers(headers ->
                            headers.setBearerAuth(apiToken)
                    )

                    .retrieve()

                    .body(JsonNode.class);

            JsonNode result = extractResult(response);

            if (!result.isArray()) {

                throw new CloudflareApiException(
                        502,
                        "Expected Mesh node array"
                );
            }

            for (JsonNode node : result) {

                String id = node.path("id").asText("");

                if (id.isBlank() || !visitedIds.add(id)) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid or duplicate Mesh node ID"
                    );
                }

                nodes.add(node);
            }

            JsonNode pagination =
                    response.path("result_info");

            long totalCount =
                    pagination.path("total_count").asLong(-1);

            int totalPages =
                    pagination.path("total_pages").asInt(-1);

            if (totalPages >= 0) {

                if (currentPage >= totalPages) {

                    if (totalCount >= 0
                            && nodes.size() < totalCount) {

                        throw new CloudflareApiException(
                                502,
                                "Incomplete Mesh inventory"
                        );
                    }

                    return nodes;
                }

            } else if (totalCount >= 0) {

                if (nodes.size() >= totalCount) {
                    return nodes;
                }

            } else if (result.size() < PAGE_SIZE) {

                return nodes;
            }

            if (result.isEmpty()) {

                throw new CloudflareApiException(
                        502,
                        "Unexpected empty Mesh page"
                );
            }
        }

        throw new CloudflareApiException(
                502,
                "Mesh pagination limit exceeded"
        );
    }

    // GET SINGLE NODE

    public JsonNode getNode(

            String accountId,

            String nodeId,

            String apiToken

    ) {

        return extractResult(

                restClient.get()

                        .uri(NODE_PATH, accountId, nodeId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    // CREATE NODE

    public JsonNode createNode(

            String accountId,

            String apiToken,

            CloudflareMeshCreateRequest request

    ) {

        return extractResult(

                restClient.post()

                        .uri(BASE_PATH, accountId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of(

                                "name", request.name().trim(),

                                "ha", Boolean.TRUE.equals(request.ha())

                        ))

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    // UPDATE NODE

    public JsonNode updateNode(

            String accountId,

            String nodeId,

            String apiToken,

            CloudflareMeshUpdateRequest request

    ) {

        return extractResult(

                restClient.patch()

                        .uri(NODE_PATH, accountId, nodeId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of(
                                "name", request.name().trim()
                        ))

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    // DELETE NODE

    public void deleteNode(

            String accountId,

            String nodeId,

            String apiToken

    ) {

        JsonNode response = restClient.delete()

                .uri(NODE_PATH, accountId, nodeId)

                .headers(headers ->
                        headers.setBearerAuth(apiToken)
                )

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // GET INSTALLATION TOKEN

    public String getToken(

            String accountId,

            String nodeId,

            String apiToken

    ) {

        JsonNode result = getNodeResource(

                accountId,

                nodeId,

                apiToken,

                "/token"

        );

        if (!result.isTextual()
                || result.asText().isBlank()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid Mesh token response"
            );
        }

        return result.asText();
    }

    // GET CONNECTIONS

    public JsonNode getConnections(

            String accountId,

            String nodeId,

            String apiToken

    ) {

        return getNodeResource(

                accountId,

                nodeId,

                apiToken,

                "/connections"

        );
    }

    // GET CONNECTOR DETAILS

    public JsonNode getConnector(

            String accountId,

            String nodeId,

            String connectorId,

            String apiToken

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                NODE_PATH
                                        + "/connectors/{connectorId}",

                                accountId,

                                nodeId,

                                connectorId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    // GET HA CONFIGURATION

    public JsonNode getConfiguration(

            String accountId,

            String nodeId,

            String apiToken

    ) {

        return getNodeResource(

                accountId,

                nodeId,

                apiToken,

                "/configurations"

        );
    }

    // UPDATE HA CONFIGURATION

    public JsonNode updateConfiguration(

            String accountId,

            String nodeId,

            String apiToken,

            Map<String, Object> configuration

    ) {

        return extractResult(

                restClient.put()

                        .uri(
                                NODE_PATH + "/configurations",
                                accountId,
                                nodeId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(configuration)

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    // MANUAL FAILOVER

    public void failover(

            String accountId,

            String nodeId,

            String apiToken,

            Map<String, Object> request

    ) {

        JsonNode response = restClient.put()

                .uri(
                        NODE_PATH + "/failover",
                        accountId,
                        nodeId
                )

                .headers(headers ->
                        headers.setBearerAuth(apiToken)
                )

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // REUSABLE GET METHOD

    private JsonNode getNodeResource(

            String accountId,

            String nodeId,

            String apiToken,

            String suffix

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                NODE_PATH + suffix,
                                accountId,
                                nodeId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .retrieve()

                        .body(JsonNode.class)

        );
    }

    private void validateSuccess(JsonNode response) {

        if (response == null
                || !response.path("success").asBoolean(false)) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Mesh API operation failed"
            );
        }
    }

    private JsonNode extractResult(JsonNode response) {

        validateSuccess(response);

        JsonNode result = response.get("result");

        if (result == null || result.isNull()) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Mesh result is missing"
            );
        }

        return result;
    }
}