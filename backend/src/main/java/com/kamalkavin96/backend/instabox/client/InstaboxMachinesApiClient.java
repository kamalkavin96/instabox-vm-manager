package com.kamalkavin96.backend.instabox.client;

import org.springframework.beans.factory.annotation.Qualifier;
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

    public JsonNode getMachine(String machineId, String apiToken) {
        return instaboxRestClient.get()
                .uri("/machines/{id}", machineId)
                .header("Authorization", "Bearer " + apiToken)
                .retrieve()
                .body(JsonNode.class);
    }

    public InstaboxMachinesListResponseDto getOrganizationMachines(String apiKey) {

        return instaboxRestClient.get()
                .uri("/machines")
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxMachinesListResponseDto.class);
    }

}