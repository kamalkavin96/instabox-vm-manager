package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationLifecycleService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Component
@RequiredArgsConstructor
public class CreateNewMachineStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationLifecycleService lifecycleService;

    // =====================================================
    // CREATE REPLACEMENT
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        lifecycleService.assertDestructiveOperationAllowed(
                context);

        if (!Boolean.TRUE.equals(
                context.state().get("oldMachineDeleted"))) {

            return JobStepResult.recoveryRequired(
                    "Old machine deletion has not been verified");
        }

        // =================================================
        // CHECK EXISTING REPLACEMENT
        // =================================================

        String replacementMachineId =
                stateService.getReplacementMachineId(context);

        if (replacementMachineId != null) {

            return replacementResult(
                    context,
                    replacementMachineId,
                    context.getStateString(
                            InstaboxRecreationConstants
                                    .CREATE_OPERATION_ID));
        }

        // =================================================
        // CHECK EXISTING CREATE OPERATION
        // =================================================

        String existingOperationId =
                context.getStateString(
                        InstaboxRecreationConstants
                                .CREATE_OPERATION_ID);

        if (existingOperationId != null) {

            return operationAccepted(existingOperationId);
        }

        if (context.recovering()
                || context.attemptNumber() > 1) {

            return recover(context);
        }

        // =================================================
        // VERIFY OLD MACHINE ABSENCE AGAIN
        // =================================================

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        if (lifecycleService.findMachine(
                context,
                oldMachineId).isPresent()) {

            return JobStepResult.recoveryRequired(
                    "Old machine still exists");
        }

        // =================================================
        // BUILD CREATE REQUEST
        // =================================================

        Map<String, Object> request =
                lifecycleService.buildCreateRequest(context);

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.CREATING);

        context.logger().info(
                "Submitting replacement machine creation request");

        // =================================================
        // CREATE MACHINE
        // =================================================

        try {

            JsonNode response =
                    lifecycleService.createMachine(
                            context,
                            request);

            String operationId =
                    lifecycleService.extractOperationId(
                            response);

            String newMachineId =
                    lifecycleService.extractCreatedMachineId(
                            response);

            if (newMachineId != null) {

                return replacementResult(
                        context,
                        newMachineId,
                        operationId);
            }

            if (operationId != null) {

                return operationAccepted(operationId);
            }

            return JobStepResult.recoveryRequired(
                    "Create response did not identify a machine "
                            + "or operation");

        } catch (RestClientException exception) {

            context.logger().warn(
                    "Replacement creation outcome is uncertain");

            return JobStepResult.recoveryRequired(
                    "Create request may have succeeded. "
                            + "Reconciliation is required");
        }
    }

    // =====================================================
    // RECOVER UNCERTAIN CREATE REQUEST
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        lifecycleService.assertDestructiveOperationAllowed(
                context);

        context.logger().info(
                "Reconciling replacement machine creation");

        // =================================================
        // CHECK DATABASE CHECKPOINT
        // =================================================

        String replacementMachineId =
                stateService.getReplacementMachineId(context);

        if (replacementMachineId != null) {

            return replacementResult(
                    context,
                    replacementMachineId,
                    context.getStateString(
                            InstaboxRecreationConstants
                                    .CREATE_OPERATION_ID));
        }

        // =================================================
        // CHECK PERSISTED OPERATION ID
        // =================================================

        String operationId =
                context.getStateString(
                        InstaboxRecreationConstants
                                .CREATE_OPERATION_ID);

        if (operationId == null) {

            operationId = context.externalOperationId();
        }

        if (operationId != null) {

            return operationAccepted(operationId);
        }

        // =================================================
        // UNKNOWN PROVIDER OUTCOME
        // =================================================

        /*
         * Do not create another machine.
         *
         * Safe recovery requires one of:
         *
         * 1. Verified provider idempotency replay.
         * 2. Operation lookup by idempotency key.
         * 3. Unique provider-side recreation identifier.
         */

        return JobStepResult.recoveryRequired(
                "Replacement creation cannot be reconciled safely. "
                        + "Provider operation lookup is required");
    }

    // =====================================================
    // REPLACEMENT IDENTIFIED
    // =====================================================

    private JobStepResult replacementResult(
            JobContext context,
            String replacementMachineId,
            String operationId) {

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        if (Objects.equals(
                oldMachineId,
                replacementMachineId)) {

            return JobStepResult.recoveryRequired(
                    "Replacement machine ID matches the old machine");
        }

        // Persist a database checkpoint before returning
        // the result to the Central Job Engine.

        stateService.recordReplacementMachine(
                context,
                replacementMachineId);

        Map<String, Object> state =
                new LinkedHashMap<>();

        state.put(
                InstaboxRecreationConstants.NEW_MACHINE_ID,
                replacementMachineId);

        state.put("createRequested", true);

        state.put("replacementIdentified", true);

        if (operationId != null) {

            state.put(
                    InstaboxRecreationConstants
                            .CREATE_OPERATION_ID,
                    operationId);
        }

        return lifecycleService.success(
                "Replacement machine identified",
                state,
                operationId);
    }

    // =====================================================
    // ASYNCHRONOUS CREATE ACCEPTED
    // =====================================================

    private JobStepResult operationAccepted(
            String operationId) {

        return lifecycleService.success(

                "Replacement machine creation accepted",

                Map.of(

                        InstaboxRecreationConstants
                                .CREATE_OPERATION_ID,
                        operationId,

                        "createRequested", true),

                operationId);
    }
}