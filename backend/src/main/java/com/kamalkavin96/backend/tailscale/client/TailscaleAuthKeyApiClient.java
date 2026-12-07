package com.kamalkavin96.backend.tailscale.client;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.tailscale.dto.request.authkey.TailscaleAuthKeyCreateRequest;
import com.kamalkavin96.backend.tailscale.services.TailscaleCredentialService;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleAuthKeyApiClient {

    private final RestClient restClient;

    private final TailscaleCredentialService credentialService;

    public TailscaleAuthKeyApiClient(

            @Qualifier("tailscaleRestClient")
            RestClient restClient,

            TailscaleCredentialService credentialService) {

        this.restClient = restClient;

        this.credentialService = credentialService;
    }

    public List<String> getKeyIds(Long accountId) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        JsonNode response = restClient.get()

            .uri("/tailnet/{tailnet}/keys", tailnet)

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .retrieve()

            .body(JsonNode.class);

        if (response == null ||
                !response.path("keys").isArray()) {

            throw new IllegalStateException(
                "Invalid Tailscale keys response"
            );
        }

        List<String> keyIds = new ArrayList<>();

        response.path("keys").forEach(node -> {

            if (node.isString()) {

                keyIds.add(node.asText());

            } else if (node.hasNonNull("id")) {

                keyIds.add(node.path("id").asText());

            } else {

                throw new IllegalStateException(
                    "Unexpected Tailscale key identifier"
                );
            }
        });

        return keyIds.stream().distinct().toList();
    }

    public JsonNode getKey(
            Long accountId,
            String keyId) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        JsonNode response = restClient.get()

            .uri(
                "/tailnet/{tailnet}/keys/{keyId}",
                tailnet,
                keyId
            )

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .retrieve()

            .body(JsonNode.class);

        if (response == null || !response.isObject()) {

            throw new IllegalStateException(
                "Invalid Tailscale key response"
            );
        }

        return response;
    }

    public JsonNode createKey(
            Long accountId,
            TailscaleAuthKeyCreateRequest request) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        Map<String, Object> createCapabilities =
            new LinkedHashMap<>();

        createCapabilities.put(
            "reusable",
            request.reusable()
        );

        createCapabilities.put(
            "ephemeral",
            request.ephemeral()
        );

        createCapabilities.put(
            "preauthorized",
            request.preauthorized()
        );

        createCapabilities.put(
            "tags",
            request.tags().stream().distinct().toList()
        );

        Map<String, Object> body = new LinkedHashMap<>();

        body.put(
            "capabilities",
            Map.of(
                "devices",
                Map.of("create", createCapabilities)
            )
        );

        body.put(
            "expirySeconds",
            request.expiryDays() * 86400L
        );

        if (request.description() != null &&
                !request.description().isBlank()) {

            body.put(
                "description",
                request.description().trim()
            );
        }

        JsonNode response = restClient.post()

            .uri("/tailnet/{tailnet}/keys", tailnet)

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .contentType(MediaType.APPLICATION_JSON)

            .body(body)

            .retrieve()

            .body(JsonNode.class);

        if (response == null || !response.isObject()) {

            throw new IllegalStateException(
                "Invalid key creation response"
            );
        }

        return response;
    }

    public void revokeKey(
            Long accountId,
            String keyId) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        restClient.delete()

            .uri(
                "/tailnet/{tailnet}/keys/{keyId}",
                tailnet,
                keyId
            )

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .retrieve()

            .toBodilessEntity();
    }

    private String getTailnet(Long accountId) {

        return credentialService
            .getCredentials(accountId)
            .tailnet();
    }

    private String getToken(Long accountId) {

        return credentialService
            .getAccessToken(accountId);
    }
}