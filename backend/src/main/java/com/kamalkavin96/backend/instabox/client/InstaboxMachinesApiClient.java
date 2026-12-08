package com.kamalkavin96.backend.instabox.client;

import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;

import tools.jackson.databind.JsonNode;

@Component
public class InstaboxMachinesApiClient {

    private static final String MACHINES = "/machines";

    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";

    private final RestClient instaboxRestClient;

    public InstaboxMachinesApiClient(
            @Qualifier("instaboxRestClient") RestClient instaboxRestClient) {

        this.instaboxRestClient = instaboxRestClient;
    }

    // =====================================================
    // GET MACHINE
    // =====================================================

    public JsonNode getMachine(
            String machineId,
            String apiToken) {

        return instaboxRestClient.get()

                .uri(MACHINES + "/{id}", machineId)

                .headers(headers -> headers.setBearerAuth(apiToken))

                .retrieve()

                .body(JsonNode.class);
    }

    // =====================================================
    // FIND MACHINE
    // =====================================================

    public Optional<JsonNode> findMachine(
            String machineId,
            String apiToken) {

        try {

            return Optional.ofNullable(
                    getMachine(machineId, apiToken));

        } catch (HttpClientErrorException.NotFound exception) {

            return Optional.empty();
        }
    }

    // =====================================================
    // MACHINE EXISTS
    // =====================================================

    public boolean machineExists(
            String machineId,
            String apiToken) {

        return findMachine(
                machineId,
                apiToken).isPresent();
    }

    // =====================================================
    // LIST ORGANIZATION MACHINES
    // =====================================================

    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey) {

        return instaboxRestClient.get()

                .uri(MACHINES)

                .header("X-API-Key", apiKey)

                .retrieve()

                .body(InstaboxMachinesListResponseDto.class);
    }

    // =====================================================
    // CREATE MACHINE
    // =====================================================

    public JsonNode createMachine(
            String apiKey,
            String idempotencyKey,
            Map<String, Object> request) {

        return instaboxRestClient.post()

                .uri(MACHINES)

                .headers(headers -> {

                    headers.setBearerAuth(apiKey);

                    headers.setContentType(
                            MediaType.APPLICATION_JSON);

                    headers.set(
                            IDEMPOTENCY_KEY,
                            idempotencyKey);
                })

                .body(request)

                .retrieve()

                .body(JsonNode.class);
    }

    // =====================================================
    // DELETE MACHINE
    // =====================================================

    public JsonNode deleteMachine(
            String machineId,
            String apiKey,
            String idempotencyKey) {

        return instaboxRestClient.delete()

                .uri(MACHINES + "/{id}", machineId)

                .headers(headers -> {

                    headers.setBearerAuth(apiKey);

                    headers.set(
                            IDEMPOTENCY_KEY,
                            idempotencyKey);
                })

                .retrieve()

                .body(JsonNode.class);
    }

    // =====================================================
    // GET OPERATION STATUS
    // =====================================================

    public JsonNode getOperation(
            String operationId,
            String apiKey) {

        return instaboxRestClient.get()

                .uri("/operations/{id}", operationId)

                .headers(headers -> headers.setBearerAuth(apiKey))

                .retrieve()

                .body(JsonNode.class);
    }
}