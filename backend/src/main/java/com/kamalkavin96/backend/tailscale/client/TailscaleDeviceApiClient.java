package com.kamalkavin96.backend.tailscale.client;

import java.util.Map;
import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.tailscale.services.TailscaleCredentialService;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleDeviceApiClient {

    private final RestClient restClient;

    private final TailscaleCredentialService credentialService;

    public TailscaleDeviceApiClient(

            @Qualifier("tailscaleRestClient")
            RestClient restClient,

            TailscaleCredentialService credentialService) {

        this.restClient = restClient;

        this.credentialService = credentialService;
    }

    public JsonNode getDevices(Long accountId) {

        String tailnet = credentialService
                .getCredentials(accountId)
                .tailnet();

        String token = credentialService
                .getAccessToken(accountId);

        JsonNode response = restClient.get()

                .uri(
                    "/tailnet/{tailnet}/devices?fields=all",
                    tailnet
                )

                .headers(headers ->
                    headers.setBearerAuth(token)
                )

                .retrieve()

                .body(JsonNode.class);

        if (response == null ||
                !response.path("devices").isArray()) {

            throw new IllegalStateException(
                "Invalid Tailscale devices response"
            );
        }

        return response.path("devices");
    }

    public JsonNode getDevice(
            Long accountId,
            String deviceId) {

        return get(
            accountId,
            "/device/{deviceId}",
            deviceId
        );
    }

    public void renameDevice(
            Long accountId,
            String deviceId,
            String name) {

        post(
            accountId,
            "/device/{deviceId}/name",
            deviceId,
            Map.of("name", name)
        );
    }

    public void updateAuthorization(
            Long accountId,
            String deviceId,
            Boolean authorized) {

        post(
            accountId,
            "/device/{deviceId}/authorized",
            deviceId,
            Map.of("authorized", authorized)
        );
    }

    public void updateTags(
            Long accountId,
            String deviceId,
            List<String> tags) {

        post(
            accountId,
            "/device/{deviceId}/tags",
            deviceId,
            Map.of("tags", tags)
        );
    }

    public void updateKeyExpiry(
            Long accountId,
            String deviceId,
            Boolean keyExpiryDisabled) {

        post(
            accountId,
            "/device/{deviceId}/key",
            deviceId,
            Map.of(
                "keyExpiryDisabled",
                keyExpiryDisabled
            )
        );
    }

    public void expireDeviceKey(
            Long accountId,
            String deviceId) {

        post(
            accountId,
            "/device/{deviceId}/expire",
            deviceId,
            Map.of()
        );
    }

    public JsonNode getRoutes(
            Long accountId,
            String deviceId) {

        return get(
            accountId,
            "/device/{deviceId}/routes",
            deviceId
        );
    }

    public void updateRoutes(
            Long accountId,
            String deviceId,
            List<String> routes) {

        post(
            accountId,
            "/device/{deviceId}/routes",
            deviceId,
            Map.of("routes", routes)
        );
    }

    public void deleteDevice(
            Long accountId,
            String deviceId) {

        restClient.delete()

            .uri(
                "/device/{deviceId}",
                deviceId
            )

            .headers(headers ->
                headers.setBearerAuth(
                    credentialService.getAccessToken(accountId)
                )
            )

            .retrieve()

            .toBodilessEntity();
    }

    private JsonNode get(
            Long accountId,
            String path,
            String deviceId) {

        JsonNode response = restClient.get()

            .uri(path, deviceId)

            .headers(headers ->
                headers.setBearerAuth(
                    credentialService.getAccessToken(accountId)
                )
            )

            .retrieve()

            .body(JsonNode.class);

        if (response == null || !response.isObject()) {

            throw new IllegalStateException(
                "Invalid Tailscale API response"
            );
        }

        return response;
    }

    private void post(
            Long accountId,
            String path,
            String deviceId,
            Object body) {

        restClient.post()

            .uri(path, deviceId)

            .headers(headers ->
                headers.setBearerAuth(
                    credentialService.getAccessToken(accountId)
                )
            )

            .contentType(MediaType.APPLICATION_JSON)

            .body(body)

            .retrieve()

            .toBodilessEntity();
    }
}