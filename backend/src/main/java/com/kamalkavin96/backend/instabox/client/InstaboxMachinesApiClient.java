package com.kamalkavin96.backend.instabox.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;

import tools.jackson.databind.JsonNode;

/**
 * API client responsible for retrieving machine details
 * from the Instabox platform.
 *
 * Supports individual machine retrieval and organization-level
 * machine retrieval with pagination.
 */
@Component
public class InstaboxMachinesApiClient {

    private final RestClient instaboxRestClient;

    public InstaboxMachinesApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient) {

        this.instaboxRestClient = instaboxRestClient;
    }

    // ###################################################
    // Retrieve Machine
    // ###################################################

    /**
     * Retrieves a specific machine from Instabox.
     *
     * @param machineId Instabox machine ID
     * @param apiToken organization API token
     * @return remote machine details
     */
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

    /**
     * Retrieves the first page of machines belonging
     * to an organization.
     *
     * @param apiKey organization API key
     * @return machine list response
     */
    public InstaboxMachinesListResponseDto getOrganizationMachines(
            String apiKey) {

        return getOrganizationMachines(apiKey, null);
    }

    /**
     * Retrieves machines belonging to an organization
     * using cursor-based pagination.
     *
     * @param apiKey organization API key
     * @param cursor pagination cursor, null for the first page
     * @return paginated machine list response
     */
    public InstaboxMachinesListResponseDto getOrganizationMachines(
            String apiKey,
            String cursor) {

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
}