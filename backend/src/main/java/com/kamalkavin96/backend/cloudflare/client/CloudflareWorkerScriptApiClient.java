package com.kamalkavin96.backend.cloudflare.client;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.cloudflare.dto.common.CloudflareApiResponse;
import com.kamalkavin96.backend.cloudflare.dto.request.worker.CloudflareWorkerSourceRequest;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class CloudflareWorkerScriptApiClient {

    private static final String BASE_PATH =
            "/accounts/{accountId}/workers/scripts/{scriptName}";

    private final RestClient restClient;

    private final ObjectMapper objectMapper;

    public CloudflareWorkerScriptApiClient(

            @Qualifier("cloudflareRestClient")
            RestClient restClient,

            ObjectMapper objectMapper

    ) {

        this.restClient = restClient;
        this.objectMapper = objectMapper;
    }

    // --------------------------------------------------
    // Download Worker source
    // --------------------------------------------------

    public ResponseEntity<byte[]> downloadSource(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return restClient.get()

                .uri(
                        BASE_PATH,
                        accountId,
                        scriptName
                )

                .headers(headers ->
                        headers.setBearerAuth(apiToken))

                .accept(MediaType.ALL)

                .retrieve()

                .toEntity(byte[].class);
    }

    // --------------------------------------------------
    // Upload single-module Worker source
    // --------------------------------------------------

    public JsonNode uploadSource(

            String accountId,

            String scriptName,

            String apiToken,

            CloudflareWorkerSourceRequest request

    ) {

        Map<String, Object> metadata =
                new LinkedHashMap<>();

        metadata.put("main_module", "worker.js");

        metadata.put(
                "compatibility_date",
                request.compatibilityDate().toString()
        );

        if (request.compatibilityFlags() != null) {

            metadata.put(
                    "compatibility_flags",
                    request.compatibilityFlags()
            );
        }

        // Preserve existing bindings and secrets where supported
        metadata.put("keep_bindings", java.util.List.of(
                "plain_text",
                "jsonb",
                "secret_text",
                "secret_key",
                "kv_namespace",
                "r2_bucket",
                "d1",
                "durable_object_namespace",
                "service",
                "queue"
        ));

        MultipartBodyBuilder builder =
                new MultipartBodyBuilder();

        builder.part(
                        "metadata",
                        objectMapper.writeValueAsString(metadata)
                )
                .contentType(MediaType.APPLICATION_JSON);

        ByteArrayResource source =
                new ByteArrayResource(
                        request.sourceCode().getBytes(
                                StandardCharsets.UTF_8
                        )
                ) {

                    @Override
                    public String getFilename() {
                        return "worker.js";
                    }
                };

        builder.part("worker.js", source)

                .contentType(
                        MediaType.parseMediaType(
                                "application/javascript+module"
                        )
                );

        return extractResult(

                restClient.put()

                        .uri(
                                BASE_PATH,
                                accountId,
                                scriptName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.MULTIPART_FORM_DATA)

                        .body(builder.build())

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Get script settings
    // --------------------------------------------------

    public JsonNode getScriptSettings(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/script-settings"
        );
    }

    // --------------------------------------------------
    // Get version settings and bindings
    // --------------------------------------------------

    public JsonNode getSettings(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/settings"
        );
    }

    // --------------------------------------------------
    // Update settings using multipart metadata
    // --------------------------------------------------

    public JsonNode updateSettings(

            String accountId,

            String scriptName,

            String apiToken,

            Map<String, Object> settings

    ) {

        MultipartBodyBuilder builder =
                new MultipartBodyBuilder();

        builder.part(
                        "settings",
                        objectMapper.writeValueAsString(settings)
                )
                .contentType(MediaType.APPLICATION_JSON);

        return extractResult(

                restClient.patch()

                        .uri(
                                BASE_PATH + "/settings",
                                accountId,
                                scriptName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.MULTIPART_FORM_DATA)

                        .body(builder.build())

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Get secrets
    // --------------------------------------------------

    public JsonNode getSecrets(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/secrets"
        );
    }

    // --------------------------------------------------
    // Add or update secret
    // --------------------------------------------------

    public void putSecret(

            String accountId,

            String scriptName,

            String apiToken,

            String secretName,

            String secretValue

    ) {

        Map<String, Object> request = Map.of(

                "name", secretName,

                "text", secretValue,

                "type", "secret_text"
        );

        CloudflareApiResponse<JsonNode> response =
                restClient.put()

                        .uri(
                                BASE_PATH + "/secrets",
                                accountId,
                                scriptName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        validateSuccess(response);
    }

    // --------------------------------------------------
    // Delete secret
    // --------------------------------------------------

    public void deleteSecret(

            String accountId,

            String scriptName,

            String apiToken,

            String secretName

    ) {

        CloudflareApiResponse<JsonNode> response =
                restClient.delete()

                        .uri(
                                BASE_PATH + "/secrets/{secretName}",
                                accountId,
                                scriptName,
                                secretName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        validateSuccess(response);
    }

    // --------------------------------------------------
    // Get Worker versions
    // --------------------------------------------------

    public JsonNode getVersions(

            String accountId,

            String scriptName,

            String apiToken,

            int page,

            int perPage

    ) {

        return extractResult(

                restClient.get()

                        .uri(builder -> builder

                                .path(BASE_PATH + "/versions")

                                .queryParam("page", page)

                                .queryParam("per_page", perPage)

                                .build(accountId, scriptName)
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Get individual version
    // --------------------------------------------------

    public JsonNode getVersion(

            String accountId,

            String scriptName,

            String apiToken,

            String versionId

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                BASE_PATH + "/versions/{versionId}",
                                accountId,
                                scriptName,
                                versionId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Get deployments
    // --------------------------------------------------

    public JsonNode getDeployments(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/deployments"
        );
    }

    // --------------------------------------------------
    // Get scheduled triggers
    // --------------------------------------------------

    public JsonNode getSchedules(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/schedules"
        );
    }

    // --------------------------------------------------
    // Get Worker subdomain
    // --------------------------------------------------

    public JsonNode getSubdomain(

            String accountId,

            String scriptName,

            String apiToken

    ) {

        return getResource(
                accountId,
                scriptName,
                apiToken,
                "/subdomain"
        );
    }

    // --------------------------------------------------
    // Get account Workers subdomain
    // --------------------------------------------------

    public JsonNode getAccountSubdomain(

            String accountId,

            String apiToken

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                "/accounts/{accountId}/workers/subdomain",
                                accountId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Get account Worker domains
    // --------------------------------------------------

    public JsonNode getDomains(

            String accountId,

            String apiToken

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                "/accounts/{accountId}/workers/domains",
                                accountId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    // --------------------------------------------------
    // Common resource GET
    // --------------------------------------------------

    private JsonNode getResource(

            String accountId,

            String scriptName,

            String apiToken,

            String resource

    ) {

        return extractResult(

                restClient.get()

                        .uri(
                                BASE_PATH + resource,
                                accountId,
                                scriptName
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        )
        );
    }

    private void validateSuccess(
            CloudflareApiResponse<?> response) {

        if (response == null
                || !Boolean.TRUE.equals(response.success())) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Worker Script API request failed"
            );
        }
    }

    private <T> T extractResult(
            CloudflareApiResponse<T> response) {

        validateSuccess(response);

        if (response.result() == null) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare Worker Script result is missing"
            );
        }

        return response.result();
    }
}