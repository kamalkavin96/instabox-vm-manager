package com.kamalkavin96.backend.client.cloudflare;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.dto.cloudflare.request.CreateAccountRequest;
import com.kamalkavin96.backend.dto.cloudflare.request.UpdateAccountName;

import tools.jackson.databind.JsonNode;

@Component
public class CloudflareAccountClient {

    private static final String ACCOUNTS = "/accounts";
    private static final String ACCOUNT = ACCOUNTS + "/{accountId}";

    private final RestClient cloudflareRestClient;

    public CloudflareAccountClient(
            @Qualifier("cloudflareRestClient") RestClient cloudflareRestClient) {
        this.cloudflareRestClient = cloudflareRestClient;
    }

    public JsonNode getAccountsList(String apiKey) {

        return cloudflareRestClient.get()
                .uri(ACCOUNTS)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode getAccountDetails(String accountId, String apiKey) {

        return cloudflareRestClient.get()
                .uri(ACCOUNT, accountId)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode createAccount(
            CreateAccountRequest request,
            String apiKey) {

        return cloudflareRestClient.post()
                .uri(ACCOUNTS)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode updateAccountName(
            UpdateAccountName request,
            String apiKey) {

        return cloudflareRestClient.put()
                .uri(ACCOUNT, request.getId())
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode deleteAccount(String accountId, String apiKey) {

        return cloudflareRestClient.delete()
                .uri(ACCOUNT, accountId)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }
}