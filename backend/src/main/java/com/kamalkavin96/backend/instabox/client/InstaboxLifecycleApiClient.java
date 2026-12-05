package com.kamalkavin96.backend.instabox.client;

import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;

import tools.jackson.databind.JsonNode;

@Component
public class InstaboxLifecycleApiClient {

    private static final String MACHINES = "/machines";
    private static final String START = "/start";
    private static final String STOP = "/stop";
    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";

    private final RestClient instaboxRestClient;

    public InstaboxLifecycleApiClient(
            @Qualifier("instaboxRestClient") RestClient instaboxRestClient) {
        this.instaboxRestClient = instaboxRestClient;
    }

    private void setAuthorization(HttpHeaders headers, String apiKey) {
        headers.setBearerAuth(apiKey);
    }

    public JsonNode startMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StartMachineRequest request) {

        return instaboxRestClient.post()
                .uri(MACHINES + "/{id}" + START, machineId)
                .headers(headers -> {
                    setAuthorization(headers, apiKey);
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.set(IDEMPOTENCY_KEY, idempotencyKey);
                })
                .body(request != null ? request : Map.of())
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode stopMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StopMachineRequest request) {

        return instaboxRestClient.post()
                .uri(MACHINES + "/{id}" + STOP, machineId)
                .headers(headers -> {
                    setAuthorization(headers, apiKey);
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.set(IDEMPOTENCY_KEY, idempotencyKey);
                })
                .body(request != null ? request : Map.of())
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode puaseMachine(
            String machineId,
            String apiKey,
            String idempotencyKey) {

        return instaboxRestClient.post()
                .uri(MACHINES + "/{id}/suspend", machineId)
                .headers(headers -> {
                    setAuthorization(headers, apiKey);
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.set(IDEMPOTENCY_KEY, idempotencyKey);
                })
                .body(Map.of())
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode resumeMachine(
            String machineId,
            String apiKey,
            String idempotencyKey) {

        return instaboxRestClient.post()
                .uri(MACHINES + "/{id}/resumme", machineId)
                .headers(headers -> {
                    setAuthorization(headers, apiKey);
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.set(IDEMPOTENCY_KEY, idempotencyKey);
                })
                .body(Map.of("vault", false))
                .retrieve()
                .body(JsonNode.class);
    }

}