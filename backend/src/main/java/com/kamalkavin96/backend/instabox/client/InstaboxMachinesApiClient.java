package com.kamalkavin96.backend.instabox.client;

import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;

import tools.jackson.databind.JsonNode;

@Component
public class InstaboxMachinesApiClient {

    private final RestClient instaboxRestClient;

    public InstaboxMachinesApiClient(
            @Qualifier("instaboxRestClient") RestClient instaboxRestClient) {

        this.instaboxRestClient = instaboxRestClient;
    }

    // ###################################################
    // Retrieve Machine
    // ###################################################

    public JsonNode getMachine(
            String machineId,
            String apiToken) {

        return instaboxRestClient.get()
                .uri("/machines/{id}", machineId)
                .header("Authorization", "Bearer " + apiToken)
                .retrieve()
                .body(JsonNode.class);
    }

    // ###################################################
    // Retrieve Organization Machines
    // ###################################################

    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey) {
        return getOrganizationMachines(apiKey, null);
    }

    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey, String cursor) {

        return instaboxRestClient.get()
                .uri(builder -> {
                    builder.path("/machines");
                    if (cursor != null && !cursor.isBlank()) {
                        builder.queryParam("cursor", cursor);
                    }
                    return builder.build();
                })
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxMachinesListResponseDto.class);
    }

    // ###################################################
    // Rename Machine
    // ###################################################

    public JsonNode renameMachine(
            String machineId,
            String machineName,
            String apiKey) {

        return instaboxRestClient.patch()
                .uri("/machines/{id}", machineId)
                .header("Authorization", "Bearer " + apiKey)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", machineName))
                .retrieve()
                .body(JsonNode.class);
    }
}