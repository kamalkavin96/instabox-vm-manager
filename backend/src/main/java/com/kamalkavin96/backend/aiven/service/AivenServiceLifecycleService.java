package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.client.AivenServiceApiClient;
import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenProviderServiceState.ServiceState;
import com.kamalkavin96.backend.aiven.dto.request.AivenServicePowerRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenServicePowerResponse;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.TransactionException;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenServiceLifecycleService {

    private static final String STATE_RUNNING = "RUNNING";
    private static final String STATE_POWEROFF = "POWEROFF";

    private final AivenServiceRepository serviceRepository;
    private final AivenServiceApiClient serviceApiClient;
    private final AivenAccountTokenService accountTokenService;

    private final Set<ServiceKey> activeOperations = ConcurrentHashMap.newKeySet();

    // ==================================================
    // POWER ON
    // ==================================================

    public AivenServicePowerResponse powerOn(
            String projectId,
            String serviceName,
            AivenServicePowerRequest request) {
        return changePowerState(
                projectId,
                serviceName,
                request,
                true);
    }

    // ==================================================
    // POWER OFF
    // ==================================================

    public AivenServicePowerResponse powerOff(
            String projectId,
            String serviceName,
            AivenServicePowerRequest request) {
        return changePowerState(
                projectId,
                serviceName,
                request,
                false);
    }

    // ==================================================
    // GET LIVE POWER STATUS
    // ==================================================

    public AivenServicePowerResponse getPowerStatus(
            String projectId,
            String serviceName,
            String userId) {
        validateIdentifiers(projectId, serviceName, userId);

        return executeExclusive(
                projectId,
                serviceName,
                () -> {
                    AivenServiceEntity service = requireService(
                            projectId,
                            serviceName);

                    String apiToken = accountTokenService
                            .getTokenForOrganization(
                                    userId,
                                    service.getOrganizationId());

                    ServiceState providerState = serviceApiClient.getServicePowerState(
                            apiToken,
                            projectId,
                            serviceName);

                    return buildResponse(
                            service,
                            providerState,
                            null,
                            false,
                            "Live service state retrieved");
                });
    }

    // ==================================================
    // COMMON POWER OPERATION
    // ==================================================

    private AivenServicePowerResponse changePowerState(
            String projectId,
            String serviceName,
            AivenServicePowerRequest request,
            boolean powered) {
        validatePowerRequest(
                projectId,
                serviceName,
                request,
                powered);

        return executeExclusive(
                projectId,
                serviceName,
                () -> executePowerChange(
                        projectId,
                        serviceName,
                        request.userId(),
                        powered));
    }

    // ==================================================
    // EXECUTE POWER CHANGE
    // ==================================================

    private AivenServicePowerResponse executePowerChange(
            String projectId,
            String serviceName,
            String userId,
            boolean powered) {
        AivenServiceEntity service = requireService(
                projectId,
                serviceName);

        String apiToken = accountTokenService.getTokenForOrganization(
                userId,
                service.getOrganizationId());

        // Always check the provider instead of relying on stale local state.
        ServiceState currentState = serviceApiClient.getServicePowerState(
                apiToken,
                projectId,
                serviceName);

        String state = normalizeState(currentState.state());

        // Idempotent operation
        if (isTargetState(state, powered)) {
            return buildResponse(
                    service,
                    currentState,
                    powered,
                    false,
                    powered
                            ? "Service is already running"
                            : "Service is already powered off");
        }

        // Protect services that are rebuilding or changing configuration.
        if (!isStableState(state)) {
            persistObservedState(service, state);

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Service is currently in state " + state
                            + ". Wait until the current operation completes.");
        }

        // Respect provider termination protection.
        if (!powered
                && Boolean.TRUE.equals(currentState.terminationProtection())) {
            persistObservedState(service, state);

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Service termination protection is enabled");
        }

        String operation = powered ? "POWER_ON" : "POWER_OFF";

        log.info(
                "Submitting Aiven service operation: operation={}, "
                        + "userId={}, organizationId={}, projectId={}, "
                        + "serviceName={}, previousState={}",
                operation,
                userId,
                service.getOrganizationId(),
                projectId,
                serviceName,
                state);

        ServiceState updatedState = powered
                ? serviceApiClient.powerOnService(
                        apiToken,
                        projectId,
                        serviceName)
                : serviceApiClient.powerOffService(
                        apiToken,
                        projectId,
                        serviceName);

        String updated = normalizeState(updatedState.state());

        boolean completed = isTargetState(updated, powered);

        String message;

        if (completed) {
            message = powered
                    ? "Service is running"
                    : "Service is powered off";
        } else {
            message = powered
                    ? "Power-on request submitted to Aiven"
                    : "Power-off request submitted to Aiven";
        }

        log.info(
                "Aiven service operation accepted: operation={}, "
                        + "projectId={}, serviceName={}, state={}, completed={}",
                operation,
                projectId,
                serviceName,
                updated,
                completed);

        return buildResponse(
                service,
                updatedState,
                powered,
                true,
                message);
    }

    // ==================================================
    // BUILD RESPONSE AND UPDATE LOCAL STATE
    // ==================================================

    private AivenServicePowerResponse buildResponse(
            AivenServiceEntity service,
            ServiceState providerState,
            Boolean requestedPowered,
            boolean commandSubmitted,
            String message) {
        String state = normalizeState(providerState.state());

        Instant observedAt = Instant.now();

        boolean localStateUpdated = persistObservedState(service, state);

        boolean completed = requestedPowered == null
                ? isStableState(state)
                : isTargetState(state, requestedPowered);

        String responseMessage = localStateUpdated
                ? message
                : message + ". Local service state could not be updated.";

        return new AivenServicePowerResponse(
                service.getOrganizationId(),
                service.getProjectId(),
                service.getServiceName(),
                state,
                requestedPowered,
                commandSubmitted,
                completed,
                localStateUpdated,
                providerState.terminationProtection(),
                observedAt,
                responseMessage);
    }

    // ==================================================
    // PERSIST OBSERVED STATE
    // ==================================================

    private boolean persistObservedState(
            AivenServiceEntity service,
            String state) {
        try {
            int updated = serviceRepository.updateServiceState(
                    service.getOrganizationId(),
                    service.getProjectId(),
                    service.getServiceName(),
                    state);

            if (updated == 0) {
                log.warn(
                        "Local Aiven service unavailable during state update: "
                                + "projectId={}, serviceName={}",
                        service.getProjectId(),
                        service.getServiceName());

                return false;
            }

            return true;

        } catch (DataAccessException | TransactionException exception) {
            log.error(
                    "Failed to persist Aiven service state: projectId={}, "
                            + "serviceName={}, state={}, errorType={}",
                    service.getProjectId(),
                    service.getServiceName(),
                    state,
                    exception.getClass().getSimpleName());

            return false;
        }
    }

    // ==================================================
    // CONCURRENT OPERATION PROTECTION
    // ==================================================

    private <T> T executeExclusive(
            String projectId,
            String serviceName,
            Supplier<T> operation) {
        ServiceKey key = new ServiceKey(
                projectId,
                serviceName);

        if (!activeOperations.add(key)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Another lifecycle operation is already in progress "
                            + "for this service");
        }

        try {
            return operation.get();
        } finally {
            activeOperations.remove(key);
        }
    }

    // ==================================================
    // SERVICE LOOKUP
    // ==================================================

    private AivenServiceEntity requireService(
            String projectId,
            String serviceName) {
        return serviceRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        serviceName)
                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.SERVICE_NOT_FOUND));
    }

    // ==================================================
    // STATE VALIDATION
    // ==================================================

    private boolean isTargetState(
            String state,
            boolean powered) {
        return powered
                ? STATE_RUNNING.equals(state)
                : STATE_POWEROFF.equals(state);
    }

    private boolean isStableState(String state) {
        return STATE_RUNNING.equals(state)
                || STATE_POWEROFF.equals(state);
    }

    private String normalizeState(String state) {
        return state == null
                ? "UNKNOWN"
                : state.trim().toUpperCase(Locale.ROOT);
    }

    // ==================================================
    // REQUEST VALIDATION
    // ==================================================

    private void validatePowerRequest(
            String projectId,
            String serviceName,
            AivenServicePowerRequest request,
            boolean powered) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Power operation request is required");
        }

        validateIdentifiers(
                projectId,
                serviceName,
                request.userId());

        if (!powered && !Boolean.TRUE.equals(request.confirmDataLoss())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Power-off requires explicit confirmation "
                            + "of potential data loss");
        }
    }

    private void validateIdentifiers(
            String projectId,
            String serviceName,
            String userId) {
        if (!StringUtils.hasText(projectId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project ID is required");
        }

        if (!StringUtils.hasText(serviceName)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service name is required");
        }

        if (!StringUtils.hasText(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Aiven account user ID is required");
        }
    }

    // ==================================================
    // INTERNAL SERVICE IDENTIFIER
    // ==================================================

    private record ServiceKey(
            String projectId,
            String serviceName) {
    }
}