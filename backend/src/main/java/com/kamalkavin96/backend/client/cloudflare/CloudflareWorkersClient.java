package com.kamalkavin96.backend.client.cloudflare;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.JsonNode;

@Component
@Slf4j
public class CloudflareWorkersClient {

    private final RestClient cloudflareRestClient;

    public CloudflareWorkersClient(
            @Qualifier("cloudflareRestClient") RestClient cloudflareRestClient) {
        this.cloudflareRestClient = cloudflareRestClient;
    }

    private static final String WORKER_SCRIPTS = "/accounts/{accountId}/workers/scripts";
    private static final String WORKER_SCRIPT = WORKER_SCRIPTS + "/{scriptName}";

    public JsonNode downloadWorkScript(
            String accountId,
            String scriptName,
            String apiKey) {

        return cloudflareRestClient.get()
                .uri(WORKER_SCRIPT, accountId, scriptName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode listWorkerScript(
            String accountId,
            String apiKey) {

        return cloudflareRestClient.get()
                .uri(WORKER_SCRIPTS, accountId)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode putWorkerScript(
            String accountId,
            String scriptName,
            String apiKey) {

        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("metadata", "{}");
        return cloudflareRestClient.put()
                .uri(WORKER_SCRIPT, accountId, scriptName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(builder.build())
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode deleteWorkerScript(
            String accountId,
            String scriptName,
            String apiKey) {

        return cloudflareRestClient.delete()
                .uri(WORKER_SCRIPT, accountId, scriptName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(JsonNode.class);
    }
}