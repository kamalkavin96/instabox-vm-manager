package com.kamalkavin96.backend.instabox.services;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxLifecycleApiClient;
import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.JsonNode;

@Slf4j
@Service
@RequiredArgsConstructor
public class InstaboxLifecycleService {

    private final InstaboxLifecycleApiClient lifecycleApiClient;
    private final InstaboxMachineService machineService;

    /**
     * Starts a machine.
     */
    public JsonNode startMachine(
            String machineId,
            StartMachineRequest request) {

        String apiKey = getApiKey(machineId);

        log.info("Starting machine: {}", machineId);

        return lifecycleApiClient.startMachine(
                machineId,
                apiKey,
                generateIdempotencyKey(),
                request);
    }

    /**
     * Stops a machine.
     */
    public JsonNode stopMachine(
            String machineId,
            StopMachineRequest request) {

        String apiKey = getApiKey(machineId);

        log.info("Stopping machine: {}", machineId);

        return lifecycleApiClient.stopMachine(
                machineId,
                apiKey,
                generateIdempotencyKey(),
                request);
    }

    /**
     * Suspends a machine.
     */
    public JsonNode suspendMachine(String machineId) {

        String apiKey = getApiKey(machineId);

        log.info("Suspending machine: {}", machineId);

        return lifecycleApiClient.suspendMachine(
                machineId,
                apiKey,
                generateIdempotencyKey());
    }

    /**
     * Resumes a suspended machine.
     */
    public JsonNode resumeMachine(String machineId) {

        String apiKey = getApiKey(machineId);

        log.info("Resuming machine: {}", machineId);

        return lifecycleApiClient.resumeMachine(
                machineId,
                apiKey,
                generateIdempotencyKey());
    }

    /**
     * Retrieves the API key associated with the machine.
     */
    private String getApiKey(String machineId) {

        InstaboxMachineResponse machine =
                machineService.getMachineByMachineId(machineId);

        InstaboxOrganizationEntity organization =
                machineService.findOrginizationById(
                        machine.getOrganizationId());

        String apiKey = organization.getApiKey();

        if (!StringUtils.hasText(apiKey)) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Instabox organization API key is not configured");
        }

        return apiKey;
    }

    /**
     * Generates a unique idempotency key.
     */
    private String generateIdempotencyKey() {

        return UUID.randomUUID().toString();
    }
}