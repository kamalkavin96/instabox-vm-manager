package com.kamalkavin96.backend.instabox.client;

import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.UUID;

@Component
public class InstaboxPortsApiClient {
    private final RestClient instaboxRestClient;

    public InstaboxPortsApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient
    ) {
        this.instaboxRestClient = instaboxRestClient;
    }

    public JsonNode addMachinePort(String machineId, String apiKey, AddMachinePortRequest request) {
        return instaboxRestClient
                .post()
                .uri("/machines/{id}/ports", machineId)
                .header("X-API-Key", apiKey)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);
    }

    public void removeMachinePort(String machineId, Long port, String apiKey) {
        instaboxRestClient
                .delete()
                .uri("/machines/{id}/ports/{port}", machineId, port)
                .header("X-API-Key", apiKey)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .retrieve()
                .toBodilessEntity();
    }

    public JsonNode renameMachinePort(String machineId, String apiKey, AddMachinePortRequest request) {
        return addMachinePort(machineId, apiKey, request);
    }

    public InstaboxPortListResponseDto getSandboxPorts(String machineId, String apiKey) {
        return instaboxRestClient
                .get()
                .uri("/machines/{machineId}/ports", machineId)
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxPortListResponseDto.class);
    }
}
