package com.kamalkavin96.backend.tailscale.client;

import java.time.Instant;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleOAuthApiClient {

    private final RestClient restClient;

    public TailscaleOAuthApiClient(
            @Qualifier("tailscaleRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public OAuthAccessToken generateAccessToken(
            String clientId,
            String clientSecret) {

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add(
                "grant_type",
                "client_credentials"
        );

        form.add("client_id", clientId);

        form.add("client_secret", clientSecret);

        JsonNode response = restClient.post()
                .uri("/oauth/token")
                .contentType(
                        MediaType.APPLICATION_FORM_URLENCODED
                )
                .body(form)
                .retrieve()
                .body(JsonNode.class);

        if (response == null ||
                response.path("access_token").asText().isBlank()) {

            throw new IllegalStateException(
                    "Invalid Tailscale OAuth response"
            );
        }

        String accessToken =
                response.path("access_token").asText();

        long expiresIn =
                response.path("expires_in").asLong(3600);

        if (expiresIn <= 0) {

            throw new IllegalStateException(
                    "Invalid OAuth token expiration"
            );
        }

        return new OAuthAccessToken(
                accessToken,
                Instant.now().plusSeconds(expiresIn)
        );
    }

    public record OAuthAccessToken(

            String accessToken,

            Instant expiresAt

    ) {

        public boolean isValid() {

            return expiresAt.isAfter(
                    Instant.now().plusSeconds(60)
            );
        }

        @Override
        public String toString() {

            return "OAuthAccessToken[REDACTED]";
        }
    }
}