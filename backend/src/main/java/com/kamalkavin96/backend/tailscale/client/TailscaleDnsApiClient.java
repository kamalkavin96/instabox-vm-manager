package com.kamalkavin96.backend.tailscale.client;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.tailscale.services.TailscaleCredentialService;

import tools.jackson.databind.JsonNode;

@Component
public class TailscaleDnsApiClient {

    private final RestClient restClient;

    private final TailscaleCredentialService credentialService;

    public TailscaleDnsApiClient(

            @Qualifier("tailscaleRestClient")
            RestClient restClient,

            TailscaleCredentialService credentialService) {

        this.restClient = restClient;
        this.credentialService = credentialService;
    }

    public JsonNode getNameservers(Long accountId) {

        return get(accountId, "nameservers");
    }

    public JsonNode getPreferences(Long accountId) {

        return get(accountId, "preferences");
    }

    public JsonNode getSearchPaths(Long accountId) {

        return get(accountId, "searchpaths");
    }

    public JsonNode getSplitDns(Long accountId) {

        return get(accountId, "split-dns");
    }

    public void updateNameservers(
            Long accountId,
            List<String> nameservers) {

        write(
            accountId,
            "nameservers",
            HttpMethod.POST,
            Map.of("dns", nameservers)
        );
    }

    public void updatePreferences(
            Long accountId,
            Boolean magicDns) {

        write(
            accountId,
            "preferences",
            HttpMethod.POST,
            Map.of("magicDNS", magicDns)
        );
    }

    public void updateSearchPaths(
            Long accountId,
            List<String> searchPaths) {

        write(
            accountId,
            "searchpaths",
            HttpMethod.POST,
            Map.of("searchPaths", searchPaths)
        );
    }

    public void replaceSplitDns(
            Long accountId,
            Map<String, List<String>> domains) {

        write(
            accountId,
            "split-dns",
            HttpMethod.PUT,
            domains
        );
    }

    public void patchSplitDns(
            Long accountId,
            Map<String, List<String>> domains) {

        write(
            accountId,
            "split-dns",
            HttpMethod.PATCH,
            domains
        );
    }

    private JsonNode get(
            Long accountId,
            String resource) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        JsonNode response = restClient.get()

            .uri(
                "/tailnet/{tailnet}/dns/{resource}",
                tailnet,
                resource
            )

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .retrieve()

            .body(JsonNode.class);

        if (response == null || !response.isObject()) {

            throw new IllegalStateException(
                "Invalid Tailscale DNS response: " + resource
            );
        }

        return response;
    }

    private void write(
            Long accountId,
            String resource,
            HttpMethod method,
            Object body) {

        String tailnet = getTailnet(accountId);

        String token = getToken(accountId);

        restClient.method(method)

            .uri(
                "/tailnet/{tailnet}/dns/{resource}",
                tailnet,
                resource
            )

            .headers(headers ->
                headers.setBearerAuth(token)
            )

            .contentType(MediaType.APPLICATION_JSON)

            .body(body)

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