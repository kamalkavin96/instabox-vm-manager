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
public class DeleteOldMachineStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationLifecycleService lifecycleService;

    // =====================================================
    // EXECUTE DELETE
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        lifecycleService.assertDestructiveOperationAllowed(
                context);

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        var machine = stateService.getMachine(context);

        if (!Objects.equals(
                machine.getMachineId(),
                oldMachineId)) {

            return JobStepResult.recoveryRequired(
                    "Old machine identity changed unexpectedly");
        }

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.DELETING);

        // =================================================
        // CHECK WHETHER MACHINE IS ALREADY DELETED
        // =================================================

        if (lifecycleService.findMachine(
                context,
                oldMachineId).isEmpty()) {

            return deletedResult(oldMachineId);
        }

        // =================================================
        // CHECK EXISTING DELETE OPERATION
        // =================================================

        String existingOperationId =
                context.getStateString(
                        InstaboxRecreationConstants
                                .DELETE_OPERATION_ID);

        if (existingOperationId != null) {

            return acceptedResult(
                    oldMachineId,
                    existingOperationId);
        }

        if (context.recovering()
                || context.attemptNumber() > 1) {

            return recover(context);
        }

        context.logger().warn(
                "Submitting deletion request for old machine");

        // =================================================
        // SEND DELETE REQUEST
        // =================================================

        try {

            JsonNode response =
                    lifecycleService.deleteMachine(
                            context,
                            oldMachineId);

            String operationId =
                    lifecycleService.extractOperationId(
                            response);

            return acceptedResult(
                    oldMachineId,
                    operationId);

        } catch (RestClientException exception) {

            // The provider may have accepted the request
            // before the connection failed.

            context.logger().warn(
                    "Delete request outcome is uncertain");

            return JobStepResult.recoveryRequired(
                    "Delete request outcome requires reconciliation");
        }
    }

    // =====================================================
    // RECONCILE DELETE
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        lifecycleService.assertDestructiveOperationAllowed(
                context);

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        context.logger().info(
                "Reconciling old machine deletion");

        if (lifecycleService.findMachine(
                context,
                oldMachineId).isEmpty()) {

            return deletedResult(oldMachineId);
        }

        String operationId =
                context.getStateString(
                        InstaboxRecreationConstants
                                .DELETE_OPERATION_ID);

        if (operationId == null) {

            operationId = context.externalOperationId();
        }

        if (operationId != null) {

            return acceptedResult(
                    oldMachineId,
                    operationId);
        }

        // Do not blindly repeat an uncertain DELETE request.

        return JobStepResult.recoveryRequired(
                "Old machine still exists and delete operation "
                        + "cannot be identified safely");
    }

    // =====================================================
    // DELETE ACCEPTED
    // =====================================================

    private JobStepResult acceptedResult(
            String oldMachineId,
            String operationId) {

        Map<String, Object> state =
                new LinkedHashMap<>();

        state.put(
                InstaboxRecreationConstants.OLD_MACHINE_ID,
                oldMachineId);

        state.put("deleteRequested", true);

        if (operationId != null) {

            state.put(
                    InstaboxRecreationConstants
                            .DELETE_OPERATION_ID,
                    operationId);
        }

        return lifecycleService.success(
                "Machine deletion request accepted",
                state,
                operationId);
    }

    // =====================================================
    // ALREADY DELETED
    // =====================================================

    private JobStepResult deletedResult(
            String oldMachineId) {

        return lifecycleService.success(

                "Old machine no longer exists",

                Map.of(
                        InstaboxRecreationConstants.OLD_MACHINE_ID,
                        oldMachineId,

                        "deleteRequested", true,

                        "oldMachineDeleted", true),

                null);
    }
}