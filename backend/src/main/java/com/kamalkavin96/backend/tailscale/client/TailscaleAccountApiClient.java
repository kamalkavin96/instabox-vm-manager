package com.kamalkavin96.backend.tailscale.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleAccountApiClient {

    private final RestClient restClient;

    public TailscaleAccountApiClient(
            @Qualifier("tailscaleRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public JsonNode getDevices(
            String tailnet,
            String accessToken) {

        JsonNode response = restClient.get()
                .uri(
                        "/tailnet/{tailnet}/devices",
                        tailnet
                )
                .headers(headers ->
                        headers.setBearerAuth(accessToken)
                )
                .retrieve()
                .body(JsonNode.class);

        if (response == null ||
                !response.path("devices").isArray()) {

            throw new IllegalStateException(
                    "Invalid Tailscale device response"
            );
        }

        return response;
    }

    public int getDeviceCount(
            String tailnet,
            String accessToken) {

        return getDevices(
                tailnet,
                accessToken
        ).path("devices").size();
    }
}