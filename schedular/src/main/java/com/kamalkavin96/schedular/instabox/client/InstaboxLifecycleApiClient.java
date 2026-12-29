package com.kamalkavin96.schedular.instabox.client;

import com.kamalkavin96.schedular.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.schedular.instabox.dto.client.request.StopMachineRequest;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.Map;

@Component
public class InstaboxLifecycleApiClient {
    private static final String MACHINES = "/machines";
    private static final String START = "/start";
    private static final String STOP = "/stop";
    private static final String SUSPEND = "/suspend";
    private static final String RESUME = "/resume";
    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";
    private final RestClient instaboxRestClient;

    public InstaboxLifecycleApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient
    ) {
        this.instaboxRestClient = instaboxRestClient;
    }

    public JsonNode startMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StartMachineRequest request
    ) {
        return executeLifecycleOperation(machineId, apiKey, idempotencyKey, START, request);
    }

    public JsonNode stopMachine(
            String machineId,
            String apiKey,
            String idempotencyKey,
            StopMachineRequest request
    ) {
        return executeLifecycleOperation(machineId, apiKey, idempotencyKey, STOP, request);
    }

    public JsonNode suspendMachine(String machineId, String apiKey, String idempotencyKey) {
        return executeLifecycleOperation(machineId, apiKey, idempotencyKey, SUSPEND, Map.of());
    }

    public JsonNode resumeMachine(String machineId, String apiKey, String idempotencyKey) {
        return resumeMachine(machineId, apiKey, idempotencyKey, false);
    }

    /** Bulk resume preserves the live machine's vault setting. */
    public JsonNode resumeMachine(String machineId, String apiKey, String idempotencyKey, boolean vault) {
        return executeLifecycleOperation(machineId, apiKey, idempotencyKey, RESUME, Map.of("vault", vault));
    }

    /**
     * Executes a machine lifecycle operation.
     */
    private JsonNode executeLifecycleOperation(
            String machineId,
            String apiKey,
            String idempotencyKey,
            String operation,
            Object request
    ) {
        return instaboxRestClient
                .post()
                .uri(MACHINES + "/{id}" + operation, machineId)
                .headers(headers -> {
                    headers.setBearerAuth(apiKey);
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.set(IDEMPOTENCY_KEY, idempotencyKey);
                })
                .body(request != null ? request : Map.of())
                .retrieve()
                .body(JsonNode.class);
    }
}
