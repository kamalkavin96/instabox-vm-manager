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
public class CloudflareZoneApiClient {

    private static final String BASE_PATH = "/zones";

    private static final String ZONE_PATH =
            BASE_PATH + "/{zoneId}";

    private static final int PAGE_SIZE = 50;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public CloudflareZoneApiClient(
            @Qualifier("cloudflareRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    // ==================================================
    // GET ALL ZONES BY ACCOUNT
    // ==================================================

    public List<JsonNode> getZones(
            String accountId,
            String apiToken) {

        List<JsonNode> zones = new ArrayList<>();

        Set<String> zoneIds = new HashSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {

            int currentPage = page;

            JsonNode response = restClient.get()

                    .uri(builder -> builder

                            .path(BASE_PATH)

                            .queryParam(
                                    "account.id",
                                    accountId
                            )

                            .queryParam(
                                    "type",
                                    "full,partial,secondary,internal"
                            )

                            .queryParam("page", currentPage)

                            .queryParam("per_page", PAGE_SIZE)

                            .queryParam("order", "name")

                            .queryParam("direction", "asc")

                            .build())

                    .headers(headers ->
                            headers.setBearerAuth(apiToken))

                    .retrieve()

                    .body(JsonNode.class);

            JsonNode result = extractResult(response);

            if (!result.isArray()) {

                throw new CloudflareApiException(
                        502,
                        "Invalid Cloudflare zone list"
                );
            }

            for (JsonNode zone : result) {

                if (!zone.isObject()) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid zone inventory item"
                    );
                }

                String zoneId =
                        zone.path("id").asText("");

                String returnedAccountId =
                        zone.path("account")
                                .path("id")
                                .asText("");

                if (zoneId.isBlank()
                        || !zoneIds.add(zoneId)
                        || !accountId.equals(returnedAccountId)) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid or duplicate zone inventory item"
                    );
                }

                zones.add(zone);
            }

            JsonNode resultInfo =
                    response.path("result_info");

            int reportedPage =
                    resultInfo.path("page")
                            .asInt(currentPage);

            int effectivePageSize =
                    resultInfo.path("per_page")
                            .asInt(PAGE_SIZE);

            int totalPages =
                    resultInfo.path("total_pages")
                            .asInt(-1);

            int totalCount =
                    resultInfo.path("total_count")
                            .asInt(-1);

            if (reportedPage != currentPage
                    || effectivePageSize <= 0) {

                throw new CloudflareApiException(
                        502,
                        "Invalid zone pagination information"
                );
            }

            boolean lastPage = totalPages >= 0

                    ? currentPage >= totalPages

                    : result.size() < effectivePageSize;

            if (lastPage) {

                if (totalCount >= 0
                        && zones.size() != totalCount) {

                    throw new CloudflareApiException(
                            502,
                            "Incomplete Cloudflare zone inventory"
                    );
                }

                return zones;
            }

            if (result.isEmpty()) {

                throw new CloudflareApiException(
                        502,
                        "Unexpected empty zone inventory page"
                );
            }
        }

        throw new CloudflareApiException(
                502,
                "Zone pagination limit exceeded"
        );
    }

    // ==================================================
    // GET INDIVIDUAL ZONE
    // ==================================================

    public JsonNode getZone(
            String zoneId,
            String apiToken) {

        return extractResult(

                restClient.get()

                        .uri(ZONE_PATH, zoneId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // CREATE ZONE
    // ==================================================

    public JsonNode createZone(
            String accountId,
            String apiToken,
            String name,
            String type) {

        Map<String, Object> request = Map.of(

                "account", Map.of(
                        "id", accountId
                ),

                "name", name,

                "type", type
        );

        return extractResult(

                restClient.post()

                        .uri(BASE_PATH)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // UPDATE ZONE
    // ==================================================

    public JsonNode updateZone(
            String zoneId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.patch()

                        .uri(ZONE_PATH, zoneId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // DELETE ZONE
    // ==================================================

    public void deleteZone(
            String zoneId,
            String apiToken) {

        JsonNode response = restClient.delete()

                .uri(ZONE_PATH, zoneId)

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // ==================================================
    // ACTIVATION CHECK
    // ==================================================

    public JsonNode triggerActivationCheck(
            String zoneId,
            String apiToken) {

        return extractResult(

                restClient.put()

                        .uri(
                                ZONE_PATH + "/activation_check",
                                zoneId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // GET ZONE SETTING
    // ==================================================

    public JsonNode getZoneSetting(
            String zoneId,
            String settingId,
            String apiToken) {

        return extractResult(

                restClient.get()

                        .uri(
                                ZONE_PATH
                                        + "/settings/{settingId}",
                                zoneId,
                                settingId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // UPDATE ZONE SETTING
    // ==================================================

    public JsonNode updateZoneSetting(
            String zoneId,
            String settingId,
            String apiToken,
            JsonNode value) {

        return extractResult(

                restClient.patch()

                        .uri(
                                ZONE_PATH
                                        + "/settings/{settingId}",
                                zoneId,
                                settingId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of("value", value))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // COMMON RESPONSE HANDLING
    // ==================================================

    private void validateSuccess(JsonNode response) {

        if (response == null
                || !response.path("success").asBoolean(false)) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Zone API request failed"
            );
        }
    }

    private JsonNode extractResult(JsonNode response) {

        validateSuccess(response);

        JsonNode result = response.get("result");

        if (result == null || result.isNull()) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Zone result is missing"
            );
        }

        return result;
    }
}