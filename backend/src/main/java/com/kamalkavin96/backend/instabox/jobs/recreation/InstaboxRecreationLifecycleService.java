package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.Instant;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.enums.JobStepOutcome;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationLifecycleService {

    private final InstaboxMachinesApiClient machinesApiClient;

    private final InstaboxRecreationStateService stateService;

    private static final Duration POLLING_INTERVAL =
            Duration.ofSeconds(10);

    // =====================================================
    // PROVIDER OPERATION STATUS
    // =====================================================

    public enum OperationStatus {

        PENDING,

        RUNNING,

        SUCCEEDED,

        FAILED,

        UNKNOWN
    }

    // =====================================================
    // SAFETY GUARD
    // =====================================================

    public void assertDestructiveOperationAllowed(
            JobContext context) {

        stateService.assertExecutionOwnership(context);

        if (!context.getInputBoolean(
                "confirmDeletion",
                false)) {

            throw new JobEngineException(
                    "DELETION_CONFIRMATION_REQUIRED",
                    "Machine deletion was not confirmed");
        }

        if (!Boolean.TRUE.equals(
                context.state().get("backupCompleted"))) {

            throw new JobEngineException(
                    "CONFIGURATION_BACKUP_REQUIRED",
                    "Configuration backup must complete first");
        }

        if (!Boolean.TRUE.equals(
                context.state().get("preflightCompleted"))) {

            throw new JobEngineException(
                    "PREFLIGHT_REQUIRED",
                    "Provider preflight must complete first");
        }

        if (!isProviderContractVerified()) {

            throw new JobEngineException(
                    "PROVIDER_CONTRACT_NOT_VERIFIED",
                    "InstaBox recreation API contracts are not verified");
        }
    }

    // =====================================================
    // PROVIDER CONTRACT VERIFICATION
    // =====================================================

    public boolean isProviderContractVerified() {

        /*
         * Keep disabled until the following are confirmed:
         *
         * 1. Create-machine request schema.
         * 2. Create-machine response schema.
         * 3. Delete-machine response schema.
         * 4. Operation status response schema.
         * 5. Idempotency support and retention.
         * 6. Reliable replacement machine identification.
         */

        return false;
    }

    // =====================================================
    // FIND MACHINE
    // =====================================================

    public Optional<JsonNode> findMachine(
            JobContext context,
            String machineId) {

        String apiKey =
                stateService.getApiKey(context);

        return machinesApiClient.findMachine(
                machineId,
                apiKey);
    }

    // =====================================================
    // DELETE MACHINE
    // =====================================================

    public JsonNode deleteMachine(
            JobContext context,
            String machineId) {

        assertDestructiveOperationAllowed(context);

        String apiKey =
                stateService.getApiKey(context);

        return machinesApiClient.deleteMachine(
                machineId,
                apiKey,
                getIdempotencyKey(context));
    }

    // =====================================================
    // CREATE MACHINE
    // =====================================================

    public JsonNode createMachine(
            JobContext context,
            Map<String, Object> request) {

        assertDestructiveOperationAllowed(context);

        String apiKey =
                stateService.getApiKey(context);

        return machinesApiClient.createMachine(
                apiKey,
                getIdempotencyKey(context),
                request);
    }

    // =====================================================
    // GET OPERATION
    // =====================================================

    public JsonNode getOperation(
            JobContext context,
            String operationId) {

        String apiKey =
                stateService.getApiKey(context);

        return machinesApiClient.getOperation(
                operationId,
                apiKey);
    }

    // =====================================================
    // STABLE IDEMPOTENCY KEY
    // =====================================================

    public String getIdempotencyKey(
            JobContext context) {

        String key = context.idempotencyKey();

        if (key == null || key.isBlank()) {

            throw new JobEngineException(
                    "IDEMPOTENCY_KEY_REQUIRED",
                    "Stable step idempotency key is required");
        }

        return key;
    }

    // =====================================================
    // BUILD CREATE REQUEST
    // =====================================================

    public Map<String, Object> buildCreateRequest(
            JobContext context) {

        Object configuration = context.state().get(
                InstaboxRecreationConstants
                        .MACHINE_CONFIGURATION);

        if (!(configuration instanceof Map<?, ?> config)
                || config.isEmpty()) {

            throw new JobEngineException(
                    "INVALID_CONFIGURATION_BACKUP",
                    "Machine configuration backup is unavailable");
        }

        /*
         * The existing machine response is not necessarily
         * a valid create-machine request.
         *
         * Implement the actual request mapping here once
         * the official provider schema is confirmed.
         */

        throw new JobEngineException(
                "CREATE_REQUEST_SCHEMA_NOT_VERIFIED",
                "InstaBox create-machine request schema is required");
    }

    // =====================================================
    // EXTRACT OPERATION ID
    // =====================================================

    public String extractOperationId(JsonNode response) {

        if (response == null || response.isNull()) {
            return null;
        }

        // Provisional response mappings.

        String operationId =
                text(response.path("operationId"));

        if (operationId != null) {
            return operationId;
        }

        operationId =
                text(response.path("operation_id"));

        if (operationId != null) {
            return operationId;
        }

        return text(
                response.path("operation").path("id"));
    }

    // =====================================================
    // EXTRACT CREATED MACHINE ID
    // =====================================================

    public String extractCreatedMachineId(
            JsonNode response) {

        if (response == null || response.isNull()) {
            return null;
        }

        // Do not use a generic top-level "id".
        // It may represent an operation rather than a machine.

        String machineId =
                text(response.path("machineId"));

        if (machineId != null) {
            return machineId;
        }

        machineId =
                text(response.path("machine_id"));

        if (machineId != null) {
            return machineId;
        }

        return text(
                response.path("machine").path("id"));
    }

    // =====================================================
    // PARSE OPERATION STATUS
    // =====================================================

    public OperationStatus getOperationStatus(
            JsonNode response) {

        if (response == null || response.isNull()) {

            return OperationStatus.UNKNOWN;
        }

        String status = response
                .path("status")
                .asText("")
                .trim()
                .toUpperCase(java.util.Locale.ROOT);

        // Provisional mappings; verify against provider schema.

        return switch (status) {

            case "PENDING", "QUEUED", "ACCEPTED" ->
                    OperationStatus.PENDING;

            case "RUNNING", "IN_PROGRESS", "PROCESSING" ->
                    OperationStatus.RUNNING;

            case "SUCCESS", "SUCCEEDED", "COMPLETED" ->
                    OperationStatus.SUCCEEDED;

            case "FAILED", "ERROR", "CANCELLED" ->
                    OperationStatus.FAILED;

            default ->
                    OperationStatus.UNKNOWN;
        };
    }

    // =====================================================
    // CHECK RUNTIME READINESS
    // =====================================================

    public boolean isMachineReady(JsonNode machine) {

        if (machine == null || machine.isNull()) {
            return false;
        }

        String state = machine
                .path("state")
                .asText("");

        boolean runtimeReady = machine
                .path("runtimeReady")
                .asBoolean(false);

        if (!runtimeReady) {

            runtimeReady = machine
                    .path("runtime_ready")
                    .asBoolean(false);
        }

        return "running".equalsIgnoreCase(state)
                && runtimeReady;
    }

    // =====================================================
    // WAITING RESULT WITH PERSISTED STATE
    // =====================================================

    public JobStepResult waiting(
            String message,
            Map<String, Object> stateUpdates,
            String operationId) {

        return JobStepResult.builder()

                .outcome(JobStepOutcome.WAITING)

                .message(message)

                .stateUpdates(stateUpdates)

                .externalOperationId(operationId)

                .nextExecutionAt(
                        Instant.now().plus(POLLING_INTERVAL))

                .build();
    }

    // =====================================================
    // SUCCESS RESULT WITH PERSISTED STATE
    // =====================================================

    public JobStepResult success(
            String message,
            Map<String, Object> stateUpdates,
            String operationId) {

        return JobStepResult.builder()

                .outcome(JobStepOutcome.SUCCESS)

                .message(message)

                .output(stateUpdates)

                .stateUpdates(stateUpdates)

                .externalOperationId(operationId)

                .build();
    }

    // =====================================================
    // RECOVERY REQUIRED WITH PERSISTED STATE
    // =====================================================

    public JobStepResult recoveryRequired(
            String message,
            Map<String, Object> stateUpdates,
            String operationId) {

        return JobStepResult.builder()

                .outcome(JobStepOutcome.RECOVERY_REQUIRED)

                .errorCode("RECOVERY_REQUIRED")

                .message(message)

                .stateUpdates(stateUpdates)

                .externalOperationId(operationId)

                .build();
    }

    // =====================================================
    // BUILD STATE UPDATES
    // =====================================================

    public Map<String, Object> state(
            String key,
            Object value) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        if (value != null) {
            result.put(key, value);
        }

        return result;
    }

    // =====================================================
    // JSON TEXT HELPER
    // =====================================================

    private String text(JsonNode node) {

        if (node == null
                || node.isNull()
                || node.isMissingNode()) {

            return null;
        }

        String value = node.asText("");

        return value.isBlank()
                ? null
                : value;
    }
}