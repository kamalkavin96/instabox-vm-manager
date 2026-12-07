package com.kamalkavin96.backend.gcp.client.organization;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.gcp.security.GcpAuthenticationService;

import tools.jackson.databind.JsonNode;

@Component
public class GcpOrganizationApiClient {

    private final RestClient restClient;

    private final GcpAuthenticationService authenticationService;

    public GcpOrganizationApiClient(
            @Qualifier("gcpResourceManagerRestClient")
            RestClient restClient,
            GcpAuthenticationService authenticationService) {

        this.restClient = restClient;
        this.authenticationService = authenticationService;
    }

    public List<JsonNode> searchOrganizations(Long accountId) {

        return searchOrganizations(
                authenticationService.getAccessToken(accountId)
        );
    }

    public List<JsonNode> searchOrganizations(String accessToken) {

        List<JsonNode> organizations = new ArrayList<>();

        Set<String> visitedTokens = new HashSet<>();

        String pageToken = null;

        do {

            String currentToken = pageToken;

            JsonNode response = restClient.get()
                    .uri(builder -> {

                        builder.path("/organizations:search")
                                .queryParam("pageSize", 100);

                        if (currentToken != null
                                && !currentToken.isBlank()) {

                            builder.queryParam(
                                    "pageToken",
                                    currentToken
                            );
                        }

                        return builder.build();
                    })
                    .headers(headers ->
                            headers.setBearerAuth(accessToken))
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null || !response.isObject()) {

                throw new IllegalStateException(
                        "Invalid organization search response"
                );
            }

            JsonNode items = response.path("organizations");

            if (items.isArray()) {

                items.forEach(organizations::add);

            } else if (!items.isMissingNode()) {

                throw new IllegalStateException(
                        "Invalid organization collection"
                );
            }

            pageToken = response.path("nextPageToken").asText("");

            if (!pageToken.isBlank()
                    && !visitedTokens.add(pageToken)) {

                throw new IllegalStateException(
                        "Repeated GCP pagination token"
                );
            }

        } while (!pageToken.isBlank());

        return organizations;
    }

    public JsonNode getOrganization(
            Long accountId,
            String organizationId) {

        validateOrganizationId(organizationId);

        return restClient.get()
                .uri("/organizations/{organizationId}",
                        organizationId)
                .headers(headers -> headers.setBearerAuth(
                        authenticationService.getAccessToken(accountId)
                ))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode getIamPolicy(
            Long accountId,
            String organizationId) {

        validateOrganizationId(organizationId);

        return restClient.post()
                .uri("/organizations/{organizationId}:getIamPolicy",
                        organizationId)
                .headers(headers -> headers.setBearerAuth(
                        authenticationService.getAccessToken(accountId)
                ))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "options",
                        Map.of("requestedPolicyVersion", 3)
                ))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode testIamPermissions(
            Long accountId,
            String organizationId,
            List<String> permissions) {

        validateOrganizationId(organizationId);

        return restClient.post()
                .uri(
                        "/organizations/{organizationId}:testIamPermissions",
                        organizationId
                )
                .headers(headers -> headers.setBearerAuth(
                        authenticationService.getAccessToken(accountId)
                ))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("permissions", permissions))
                .retrieve()
                .body(JsonNode.class);
    }

    private void validateOrganizationId(String organizationId) {

        if (organizationId == null
                || !organizationId.matches("\\d+")) {

            throw new IllegalArgumentException(
                    "Invalid GCP organization ID"
            );
        }
    }
}