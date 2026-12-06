package com.kamalkavin96.backend.cloudflare.client;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import tools.jackson.databind.JsonNode;

@Component
public class CloudflareTunnelApiClient {

    private static final String BASE_PATH =
            "/accounts/{accountId}/cfd_tunnel";

    private static final String TUNNEL_PATH =
            BASE_PATH + "/{tunnelId}";

    private static final int PAGE_SIZE = 100;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public CloudflareTunnelApiClient(
            @Qualifier("cloudflareRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    // ==================================================
    // GET ALL TUNNELS
    // ==================================================

    public List<JsonNode> getTunnels(
            String accountId,
            String apiToken) {

        List<JsonNode> tunnels = new ArrayList<>();

        Set<String> tunnelIds = new HashSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {

            int currentPage = page;

            JsonNode response = restClient.get()

                    .uri(builder -> builder

                            .path(BASE_PATH)

                            .queryParam("is_deleted", false)

                            .queryParam("page", currentPage)

                            .queryParam("per_page", PAGE_SIZE)

                            .build(accountId))

                    .headers(headers ->
                            headers.setBearerAuth(apiToken))

                    .retrieve()

                    .body(JsonNode.class);

            JsonNode result = extractResult(response);

            if (!result.isArray()) {

                throw new CloudflareApiException(
                        502,
                        "Invalid Cloudflare tunnel list"
                );
            }

            for (JsonNode tunnel : result) {

                if (!tunnel.isObject()) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid tunnel inventory item"
                    );
                }

                String tunnelId =
                        tunnel.path("id").asText("");

                if (tunnelId.isBlank()
                        || !tunnelIds.add(tunnelId)) {

                    throw new CloudflareApiException(
                            502,
                            "Missing or duplicate tunnel identifier"
                    );
                }

                tunnels.add(tunnel);
            }

            JsonNode resultInfo =
                    response.path("result_info");

            int effectivePageSize =
                    resultInfo.path("per_page")
                            .asInt(PAGE_SIZE);

            if (effectivePageSize <= 0) {

                throw new CloudflareApiException(
                        502,
                        "Invalid tunnel pagination information"
                );
            }

            int reportedPage =
                    resultInfo.path("page").asInt(currentPage);

            if (reportedPage != currentPage) {

                throw new CloudflareApiException(
                        502,
                        "Unexpected tunnel pagination page"
                );
            }

            if (result.size() < effectivePageSize) {
                return tunnels;
            }
        }

        throw new CloudflareApiException(
                502,
                "Tunnel pagination limit exceeded"
        );
    }

    // ==================================================
    // GET TUNNEL
    // ==================================================

    public JsonNode getTunnel(
            String accountId,
            String tunnelId,
            String apiToken) {

        return getResource(
                accountId,
                tunnelId,
                apiToken,
                ""
        );
    }

    // ==================================================
    // CREATE TUNNEL
    // ==================================================

    public JsonNode createTunnel(
            String accountId,
            String apiToken,
            String name) {

        Map<String, Object> request = Map.of(
                "name", name,
                "config_src", "cloudflare"
        );

        return extractResult(

                restClient.post()

                        .uri(BASE_PATH, accountId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // UPDATE TUNNEL
    // ==================================================

    public JsonNode updateTunnel(
            String accountId,
            String tunnelId,
            String apiToken,
            String name) {

        return extractResult(

                restClient.patch()

                        .uri(
                                TUNNEL_PATH,
                                accountId,
                                tunnelId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of("name", name))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // DELETE TUNNEL
    // ==================================================

    public void deleteTunnel(
            String accountId,
            String tunnelId,
            String apiToken) {

        JsonNode response = restClient.delete()

                .uri(
                        TUNNEL_PATH,
                        accountId,
                        tunnelId
                )

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // ==================================================
    // GET TUNNEL TOKEN
    // ==================================================

    public String getTunnelToken(
            String accountId,
            String tunnelId,
            String apiToken) {

        JsonNode result = getResource(
                accountId,
                tunnelId,
                apiToken,
                "/token"
        );

        return extractToken(result);
    }

    // ==================================================
    // GET TUNNEL CONFIGURATION
    // ==================================================

    public JsonNode getConfiguration(
            String accountId,
            String tunnelId,
            String apiToken) {

        return getResource(
                accountId,
                tunnelId,
                apiToken,
                "/configurations"
        );
    }

    // ==================================================
    // UPDATE TUNNEL CONFIGURATION
    // ==================================================

    public JsonNode updateConfiguration(
            String accountId,
            String tunnelId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.put()

                        .uri(
                                TUNNEL_PATH + "/configurations",
                                accountId,
                                tunnelId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // RESET CONFIGURATION
    // ==================================================

    public void resetConfiguration(
            String accountId,
            String tunnelId,
            String apiToken) {

        JsonNode response = restClient.delete()

                .uri(
                        TUNNEL_PATH + "/configurations",
                        accountId,
                        tunnelId
                )

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // ==================================================
    // GET CONNECTIONS
    // ==================================================

    public JsonNode getConnections(
            String accountId,
            String tunnelId,
            String apiToken) {

        return getResource(
                accountId,
                tunnelId,
                apiToken,
                "/connections"
        );
    }

    // ==================================================
    // CLEAN UP CONNECTIONS
    // ==================================================

    public void cleanupConnections(
            String accountId,
            String tunnelId,
            String apiToken,
            String clientId) {

        JsonNode response = restClient.delete()

                .uri(builder -> {

                    builder.path(
                            TUNNEL_PATH + "/connections"
                    );

                    if (clientId != null
                            && !clientId.isBlank()) {

                        builder.queryParam(
                                "client_id",
                                clientId
                        );
                    }

                    return builder.build(
                            accountId,
                            tunnelId
                    );
                })

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // ==================================================
    // GET CONNECTOR
    // ==================================================

    public JsonNode getConnector(
            String accountId,
            String tunnelId,
            String connectorId,
            String apiToken) {

        return extractResult(

                restClient.get()

                        .uri(
                                TUNNEL_PATH
                                        + "/connectors/{connectorId}",
                                accountId,
                                tunnelId,
                                connectorId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // GET MANAGEMENT TOKEN
    // ==================================================

    public String getManagementToken(
            String accountId,
            String tunnelId,
            String apiToken) {

        JsonNode result = extractResult(

                restClient.post()

                        .uri(
                                TUNNEL_PATH + "/management",
                                accountId,
                                tunnelId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );

        return extractToken(result);
    }

    // ==================================================
    // COMMON METHODS
    // ==================================================

    private JsonNode getResource(
            String accountId,
            String tunnelId,
            String apiToken,
            String resource) {

        return extractResult(

                restClient.get()

                        .uri(
                                TUNNEL_PATH + resource,
                                accountId,
                                tunnelId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    private void validateSuccess(JsonNode response) {

        if (response == null
                || !response.path("success").asBoolean(false)) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Tunnel API request failed"
            );
        }
    }

    private JsonNode extractResult(JsonNode response) {

        validateSuccess(response);

        JsonNode result = response.get("result");

        if (result == null || result.isNull()) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Tunnel result is missing"
            );
        }

        return result;
    }

    private String extractToken(JsonNode result) {

        if (!result.isTextual()
                || result.asText().isBlank()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid Cloudflare Tunnel token response"
            );
        }

        return result.asText();
    }
}