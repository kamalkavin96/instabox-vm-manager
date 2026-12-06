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
public class CloudflareDnsRecordApiClient {

    private static final String BASE_PATH =
            "/zones/{zoneId}/dns_records";

    private static final String RECORD_PATH =
            BASE_PATH + "/{recordId}";

    private static final int PAGE_SIZE = 100;

    private static final int MAX_PAGES = 10000;

    private final RestClient restClient;

    public CloudflareDnsRecordApiClient(
            @Qualifier("cloudflareRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    // ==================================================
    // GET ALL DNS RECORDS
    // ==================================================

    public List<JsonNode> getDnsRecords(
            String zoneId,
            String apiToken) {

        List<JsonNode> records = new ArrayList<>();

        Set<String> recordIds = new HashSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {

            int currentPage = page;

            JsonNode response = restClient.get()

                    .uri(builder -> builder

                            .path(BASE_PATH)

                            .queryParam("page", currentPage)

                            .queryParam("per_page", PAGE_SIZE)

                            .build(zoneId))

                    .headers(headers ->
                            headers.setBearerAuth(apiToken))

                    .retrieve()

                    .body(JsonNode.class);

            JsonNode result = extractResult(response);

            if (!result.isArray()) {

                throw new CloudflareApiException(
                        502,
                        "Invalid Cloudflare DNS record list"
                );
            }

            for (JsonNode record : result) {

                String recordId =
                        record.path("id").asText("");

                if (!record.isObject()
                        || recordId.isBlank()
                        || !recordIds.add(recordId)) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid or duplicate DNS record"
                    );
                }

                records.add(record);
            }

            JsonNode resultInfo =
                    response.path("result_info");

            int reportedPage =
                    resultInfo.path("page").asInt(currentPage);

            int effectivePageSize =
                    resultInfo.path("per_page").asInt(PAGE_SIZE);

            int totalPages =
                    resultInfo.path("total_pages").asInt(-1);

            int totalCount =
                    resultInfo.path("total_count").asInt(-1);

            if (reportedPage != currentPage
                    || effectivePageSize <= 0) {

                throw new CloudflareApiException(
                        502,
                        "Invalid DNS pagination metadata"
                );
            }

            boolean lastPage = totalPages >= 0

                    ? currentPage >= totalPages

                    : result.size() < effectivePageSize;

            if (lastPage) {

                if (totalCount >= 0
                        && records.size() != totalCount) {

                    throw new CloudflareApiException(
                            502,
                            "Incomplete DNS record inventory"
                    );
                }

                return records;
            }

            if (result.isEmpty()) {

                throw new CloudflareApiException(
                        502,
                        "Unexpected empty DNS record page"
                );
            }
        }

        throw new CloudflareApiException(
                502,
                "DNS record pagination limit exceeded"
        );
    }

    // ==================================================
    // GET DNS RECORD
    // ==================================================

    public JsonNode getDnsRecord(
            String zoneId,
            String recordId,
            String apiToken) {

        return extractResult(

                restClient.get()

                        .uri(
                                RECORD_PATH,
                                zoneId,
                                recordId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // CREATE DNS RECORD
    // ==================================================

    public JsonNode createDnsRecord(
            String zoneId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.post()

                        .uri(BASE_PATH, zoneId)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(JsonNode.class)
        );
    }

    // ==================================================
    // UPDATE DNS RECORD
    // ==================================================

    public JsonNode updateDnsRecord(
            String zoneId,
            String recordId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.patch()

                        .uri(
                                RECORD_PATH,
                                zoneId,
                                recordId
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
    // REPLACE DNS RECORD
    // ==================================================

    public JsonNode replaceDnsRecord(
            String zoneId,
            String recordId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.put()

                        .uri(
                                RECORD_PATH,
                                zoneId,
                                recordId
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
    // DELETE DNS RECORD
    // ==================================================

    public void deleteDnsRecord(
            String zoneId,
            String recordId,
            String apiToken) {

        JsonNode response = restClient.delete()

                .uri(
                        RECORD_PATH,
                        zoneId,
                        recordId
                )

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);

        validateSuccess(response);
    }

    // ==================================================
    // BATCH OPERATIONS
    // ==================================================

    public JsonNode batchDnsRecords(
            String zoneId,
            String apiToken,
            Map<String, Object> request) {

        return extractResult(

                restClient.post()

                        .uri(
                                BASE_PATH + "/batch",
                                zoneId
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
    // COMMON METHODS
    // ==================================================

    private void validateSuccess(JsonNode response) {

        if (response == null
                || !response.path("success").asBoolean(false)) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare DNS API request failed"
            );
        }
    }

    private JsonNode extractResult(JsonNode response) {

        validateSuccess(response);

        JsonNode result = response.get("result");

        if (result == null || result.isNull()) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare DNS result is missing"
            );
        }

        return result;
    }
}