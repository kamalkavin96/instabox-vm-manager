package com.kamalkavin96.backend.instabox.client;

import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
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
    private static final String SUSPEND = "/suspend";
    private static final String RESUME = "/resume";

    private static final String IDEMPOTENCY_KEY =
            "Idempotency-Key";

    private final RestClient instaboxRestClient;

    public InstaboxLifecycleApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient) {

        this.instaboxRestClient = instaboxRestClient;
    }

    public JsonNode startMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StartMachineRequest request) {

        return executeLifecycleOperation(
                machineId,
                apiKey,
                idempotencyKey,
                START,
                request);
    }

    public JsonNode stopMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StopMachineRequest request) {

        return executeLifecycleOperation(
                machineId,
                apiKey,
                idempotencyKey,
                STOP,
                request);
    }

    public JsonNode suspendMachine(
            String machineId,
            String apiKey,
            String idempotencyKey) {

        return executeLifecycleOperation(
                machineId,
                apiKey,
                idempotencyKey,
                SUSPEND,
                Map.of());
    }

    public JsonNode resumeMachine(
            String machineId,
            String apiKey,
            String idempotencyKey) {

        return executeLifecycleOperation(
                machineId,
                apiKey,
                idempotencyKey,
                RESUME,
                Map.of("vault", false));
    }

    /**
     * Executes a machine lifecycle operation.
     */
    private JsonNode executeLifecycleOperation(
            String machineId,
            String apiKey,
            String idempotencyKey,
            String operation,
            Object request) {

        return instaboxRestClient.post()
                .uri(
                        MACHINES + "/{id}" + operation,
                        machineId)
                .headers(headers -> {

                    headers.setBearerAuth(apiKey);

                    headers.setContentType(
                            MediaType.APPLICATION_JSON);

                    headers.set(
                            IDEMPOTENCY_KEY,
                            idempotencyKey);
                })
                .body(request != null ? request : Map.of())
                .retrieve()
                .body(JsonNode.class);
    }
}