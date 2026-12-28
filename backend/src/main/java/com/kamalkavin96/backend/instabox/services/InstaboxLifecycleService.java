package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.client.InstaboxLifecycleApiClient;
import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import java.util.UUID;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class InstaboxLifecycleService {
    private final InstaboxLifecycleApiClient lifecycleApiClient;
    private final InstaboxMachineService machineService;
    private final Set<String> activeLifecycle = ConcurrentHashMap.newKeySet();

    /** Short request-scoped reservation shared by scheduled and interactive lifecycle actions. */
    public <T> T withMachineLifecycle(String machineId, Supplier<T> action) {
        if (!activeLifecycle.add(machineId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another lifecycle operation is active for this VM");
        try { return action.get(); }
        finally { activeLifecycle.remove(machineId); }
    }

    /**
     * Starts a machine.
     */
    public JsonNode startMachine(String machineId, StartMachineRequest request) {
        return withMachineLifecycle(machineId, () -> {
            String apiKey = getApiKey(machineId);
            log.info("Starting machine: {}", machineId);
            return lifecycleApiClient.startMachine(machineId, apiKey, generateIdempotencyKey(), request);
        });
    }

    /**
     * Stops a machine.
     */
    public JsonNode stopMachine(String machineId, StopMachineRequest request) {
        return withMachineLifecycle(machineId, () -> {
            String apiKey = getApiKey(machineId);
            log.info("Stopping machine: {}", machineId);
            return lifecycleApiClient.stopMachine(machineId, apiKey, generateIdempotencyKey(), request);
        });
    }

    /**
     * Suspends a machine.
     */
    public JsonNode suspendMachine(String machineId) {
        return withMachineLifecycle(machineId, () -> {
            String apiKey = getApiKey(machineId);
            log.info("Suspending machine: {}", machineId);
            return lifecycleApiClient.suspendMachine(machineId, apiKey, generateIdempotencyKey());
        });
    }

    /**
     * Resumes a suspended machine.
     */
    public JsonNode resumeMachine(String machineId) {
        return withMachineLifecycle(machineId, () -> {
            String apiKey = getApiKey(machineId);
            log.info("Resuming machine: {}", machineId);
            return lifecycleApiClient.resumeMachine(machineId, apiKey, generateIdempotencyKey());
        });
    }

    /** Explicit vault value from the freshly read machine, not a global default. */
    public JsonNode resumeMachine(String machineId, boolean vault) {
        return withMachineLifecycle(machineId, () -> lifecycleApiClient.resumeMachine(machineId, getApiKey(machineId), generateIdempotencyKey(), vault));
    }

    /**
     * Retrieves the API key associated with the machine.
     */
    private String getApiKey(String machineId) {
        InstaboxMachineResponse machine = machineService.getMachineByMachineId(machineId);
        InstaboxOrganizationEntity organization = machineService.findOrginizationById(machine.getOrganizationId());
        String apiKey = organization.getApiKey();
        if (!StringUtils.hasText(apiKey)) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Instabox organization API key is not configured");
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
