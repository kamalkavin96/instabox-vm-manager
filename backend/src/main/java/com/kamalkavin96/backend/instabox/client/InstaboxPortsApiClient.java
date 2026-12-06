package com.kamalkavin96.backend.instabox.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto;

import tools.jackson.databind.JsonNode;

@Component 
public class InstaboxPortsApiClient {

    private final RestClient instaboxRestClient;

    public InstaboxPortsApiClient(@Qualifier("instaboxRestClient") RestClient instaboxRestClient) {
        this.instaboxRestClient = instaboxRestClient;
    }

    public JsonNode addMachinePort(
            String machineId,
            String apiKey,
            AddMachinePortRequest request) {

        return instaboxRestClient.post()
                .uri("/machines/{id}/ports", machineId)
                .header("Authorization", "Bearer " + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode removeMachinePort(
            String machineId,
            Long port,
            String apiKey) {

        return instaboxRestClient.delete()
                .uri("/machines/{id}/ports/{port}", machineId, port)
                .header("Authorization", "Bearer " + apiKey)
                .retrieve()
                .body(JsonNode.class);
    }

    public JsonNode renameMachinePort(
            String machineId,
            String apiKey,
            AddMachinePortRequest request) {

        return instaboxRestClient.post()
                .uri("/machines/{id}/ports", machineId)
                .header("Authorization", "Bearer " + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);
    }

    public InstaboxPortListResponseDto getSandboxPorts(String machineId, String apiKey) {
        return instaboxRestClient.get()
                .uri("/machines/{machineId}/ports", machineId)
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxPortListResponseDto.class);
    } 





}
