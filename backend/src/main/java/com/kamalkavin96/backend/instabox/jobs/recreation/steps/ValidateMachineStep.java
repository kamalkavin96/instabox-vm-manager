package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Component
@RequiredArgsConstructor
public class ValidateMachineStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxMachinesApiClient machinesApiClient;

    @Override
    public JobStepResult execute(JobContext context) {

        context.logger().info(
                "Validating InstaBox machine recreation");

        // =================================================
        // VALIDATE DELETION CONFIRMATION
        // =================================================

        if (!context.getInputBoolean(
                "confirmDeletion",
                false)) {

            return JobStepResult.failure(
                    "DELETION_CONFIRMATION_REQUIRED",
                    "Machine deletion was not confirmed");
        }

        // =================================================
        // INITIALIZE MACHINE RECREATION
        // =================================================

        var machine = stateService.initialize(context);

        String machineId = machine.getMachineId();

        if (machineId == null || machineId.isBlank()) {

            return JobStepResult.failure(
                    "INVALID_MACHINE_ID",
                    "External machine ID is unavailable");
        }

        // =================================================
        // GET ORGANIZATION CREDENTIALS
        // =================================================

        String apiKey = stateService.getApiKey(context);

        // =================================================
        // VALIDATE MACHINE WITH PROVIDER
        // =================================================

        JsonNode remoteMachine = machinesApiClient
                .getMachine(machineId, apiKey);

        if (remoteMachine == null
                || remoteMachine.isNull()
                || !remoteMachine.isObject()) {

            return JobStepResult.failure(
                    "INVALID_MACHINE_RESPONSE",
                    "InstaBox returned an invalid machine response");
        }

        String remoteId = remoteMachine
                .path("id")
                .asText("");

        if (!machineId.equals(remoteId)) {

            return JobStepResult.failure(
                    "MACHINE_ID_MISMATCH",
                    "Provider machine ID does not match");
        }

        // =================================================
        // PERSIST VALIDATION RESULT
        // =================================================

        Map<String, Object> state = Map.of(

                InstaboxRecreationConstants.INTERNAL_MACHINE_ID,
                machine.getId(),

                InstaboxRecreationConstants.OLD_MACHINE_ID,
                machineId,

                InstaboxRecreationConstants.ORGANIZATION_ID,
                machine.getOrganizationId(),

                "machineValidated",
                true
        );

        context.logger().info(
                "Machine validation completed successfully");

        return JobStepResult.success(
                Map.of(
                        "validated", true,
                        "machineId", machineId),
                state);
    }

    @Override
    public JobStepResult recover(JobContext context) {

        return execute(context);
    }
}