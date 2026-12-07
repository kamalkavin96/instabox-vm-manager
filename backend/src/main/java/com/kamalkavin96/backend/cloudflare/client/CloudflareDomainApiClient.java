package com.kamalkavin96.backend.cloudflare.client;

import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.*;

@Component
public class CloudflareDomainApiClient {

    private static final String BASE_PATH =
            "/accounts/{accountId}/registrar";

    private static final String REGISTRATIONS_PATH =
            BASE_PATH + "/registrations";

    private static final String DOMAIN_PATH =
            REGISTRATIONS_PATH + "/{domainName}";

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public CloudflareDomainApiClient(

            @Qualifier("cloudflareRestClient")
            RestClient restClient

    ) {
        this.restClient = restClient;
    }

    // LIST REGISTERED DOMAINS

    public List<JsonNode> getDomains(
            String accountId,
            String apiToken
    ) {

        List<JsonNode> domains = new ArrayList<>();

        Set<String> visitedCursors = new HashSet<>();
        Set<String> visitedDomains = new HashSet<>();

        String cursor = null;

        for (int page = 0; page < MAX_PAGES; page++) {

            String currentCursor = cursor;

            JsonNode response = restClient.get()

                    .uri(builder -> {

                        builder.path(REGISTRATIONS_PATH);

                        if (currentCursor != null) {
                            builder.queryParam(
                                    "cursor",
                                    currentCursor
                            );
                        }

                        return builder.build(accountId);
                    })

                    .headers(headers ->
                            headers.setBearerAuth(apiToken)
                    )

                    .retrieve()
                    .body(JsonNode.class);

            JsonNode result = extractResult(response);

            if (!result.isArray()) {
                throw new CloudflareApiException(
                        502,
                        "Expected domain registration array"
                );
            }

            for (JsonNode domain : result) {

                String name = domain
                        .path("domain_name")
                        .asText("");

                if (name.isBlank()
                        || !visitedDomains.add(name)) {

                    throw new CloudflareApiException(
                            502,
                            "Invalid or duplicate domain"
                    );
                }

                domains.add(domain);
            }

            cursor = response
                    .path("result_info")
                    .path("cursor")
                    .asText("");

            if (cursor.isBlank()) {
                return domains;
            }

            if (!visitedCursors.add(cursor)) {

                throw new CloudflareApiException(
                        502,
                        "Repeated Registrar pagination cursor"
                );
            }
        }

        throw new CloudflareApiException(
                502,
                "Registrar pagination limit exceeded"
        );
    }

    // GET DOMAIN

    public JsonNode getDomain(
            String accountId,
            String domainName,
            String apiToken
    ) {

        return getResult(
                DOMAIN_PATH,
                apiToken,
                accountId,
                domainName
        );
    }

    // SEARCH DOMAINS

    public JsonNode searchDomains(
            String accountId,
            String keyword,
            String apiToken
    ) {

        return extractResult(

                restClient.get()

                        .uri(builder -> builder

                                .path(BASE_PATH + "/domain-search")

                                .queryParam("q", keyword)

                                .build(accountId)
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .retrieve()
                        .body(JsonNode.class)
        );
    }

    // CHECK AVAILABILITY AND PRICING

    public JsonNode checkDomains(
            String accountId,
            List<String> domains,
            String apiToken
    ) {

        return postResult(

                BASE_PATH + "/domain-check",

                Map.of("domains", domains),

                apiToken,

                accountId
        );
    }

    // REGISTER DOMAIN

    public JsonNode registerDomain(
            String accountId,
            String domainName,
            boolean autoRenew,
            String apiToken
    ) {

        return extractResult(

                restClient.post()

                        .uri(
                                REGISTRATIONS_PATH,
                                accountId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .header("Prefer", "respond-async")

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of(

                                "domain_name", domainName,

                                "auto_renew", autoRenew

                        ))

                        .retrieve()
                        .body(JsonNode.class)
        );
    }

    // UPDATE AUTO RENEWAL

    public JsonNode updateDomain(
            String accountId,
            String domainName,
            boolean autoRenew,
            String apiToken
    ) {

        return extractResult(

                restClient.patch()

                        .uri(
                                DOMAIN_PATH,
                                accountId,
                                domainName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .header("Prefer", "respond-async")

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(Map.of(
                                "auto_renew", autoRenew
                        ))

                        .retrieve()
                        .body(JsonNode.class)
        );
    }

    // REGISTRATION STATUS

    public JsonNode getRegistrationStatus(
            String accountId,
            String domainName,
            String apiToken
    ) {

        return getResult(

                DOMAIN_PATH + "/registration-status",

                apiToken,

                accountId,

                domainName
        );
    }

    // UPDATE STATUS

    public JsonNode getUpdateStatus(
            String accountId,
            String domainName,
            String apiToken
    ) {

        return getResult(

                DOMAIN_PATH + "/update-status",

                apiToken,

                accountId,

                domainName
        );
    }

    // SUPPORTED EXTENSIONS

    public JsonNode getExtensions(
            String accountId,
            String apiToken,
            String cursor
    ) {

        JsonNode response = restClient.get()

                .uri(builder -> {

                    builder.path(BASE_PATH + "/extensions");

                    if (cursor != null && !cursor.isBlank()) {
                        builder.queryParam("cursor", cursor);
                    }

                    return builder.build(accountId);
                })

                .headers(headers ->
                        headers.setBearerAuth(apiToken)
                )

                .retrieve()
                .body(JsonNode.class);

        extractResult(response);

        // Preserve pagination metadata.

        return response;
    }

    // EXTENSION REQUIREMENTS

    public JsonNode getExtension(
            String accountId,
            String extension,
            String apiToken
    ) {

        return getResult(

                BASE_PATH + "/extensions/{extension}",

                apiToken,

                accountId,

                extension
        );
    }

    // TRANSFER ELIGIBILITY

    public JsonNode checkTransfer(
            String accountId,
            Map<String, Object> request,
            String apiToken
    ) {

        return postResult(

                BASE_PATH + "/domain-transfer-check",

                request,

                apiToken,

                accountId
        );
    }

    // TRANSFER STATUS

    public JsonNode getTransferStatus(
            String accountId,
            String domainName,
            String apiToken
    ) {

        return getResult(

                DOMAIN_PATH + "/transfer-in-status",

                apiToken,

                accountId,

                domainName
        );
    }

    // REUSABLE GET

    private JsonNode getResult(
            String path,
            String apiToken,
            Object... uriVariables
    ) {

        return extractResult(

                restClient.get()

                        .uri(path, uriVariables)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .retrieve()
                        .body(JsonNode.class)
        );
    }

    // REUSABLE POST

    private JsonNode postResult(
            String path,
            Object request,
            String apiToken,
            Object... uriVariables
    ) {

        return extractResult(

                restClient.post()

                        .uri(path, uriVariables)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken)
                        )

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()
                        .body(JsonNode.class)
        );
    }

    private JsonNode extractResult(JsonNode response) {

        if (response == null
                || !response.path("success").asBoolean(false)) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Registrar operation failed"
            );
        }

        JsonNode result = response.get("result");

        if (result == null || result.isNull()) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Registrar result missing"
            );
        }

        return result;
    }
}