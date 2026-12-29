package com.kamalkavin96.schedular.instabox.client;

import com.kamalkavin96.schedular.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

import java.util.Map;
import java.util.UUID;

@Component
public class InstaboxMachinesApiClient {
    private final RestClient instaboxRestClient;

    public InstaboxMachinesApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient
    ) {
        this.instaboxRestClient = instaboxRestClient;
    }

    // ###################################################
    // Retrieve Machine
    // ###################################################
    public JsonNode getMachine(String machineId, String apiToken) {
        return instaboxRestClient
                .get()
                .uri("/machines/{id}", machineId)
                .header("Authorization", "Bearer " + apiToken)
                .retrieve()
                .body(JsonNode.class);
    }

    /** Full provider machine details; never infer live state from local rows. */
    public InstaboxMachinesListResponseDto.Machine getMachineDetails(String machineId, String apiToken) {
        return instaboxRestClient.get()
                .uri("/machines/{id}", machineId)
                .headers(headers -> headers.setBearerAuth(apiToken))
                .retrieve()
                .body(InstaboxMachinesListResponseDto.Machine.class);
    }

    // ###################################################
    // Retrieve Organization Machines
    // ###################################################
    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey) {
        return getOrganizationMachines(apiKey, null);
    }

    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey, String cursor) {
        return instaboxRestClient
                .get()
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
    public JsonNode renameMachine(String machineId, String machineName, String apiKey) {
        return instaboxRestClient
                .patch()
                .uri("/machines/{id}", machineId)
                .header("Authorization", "Bearer " + apiKey)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", machineName))
                .retrieve()
                .body(JsonNode.class);
    }
}
