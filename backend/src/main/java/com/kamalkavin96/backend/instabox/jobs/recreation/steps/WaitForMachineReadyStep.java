package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.time.Duration;
import java.util.Map;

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
public class WaitForMachineReadyStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationLifecycleService lifecycleService;

    @Override
    public JobStepResult execute(JobContext context) {

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.WAITING_FOR_READY);

        if (!Boolean.TRUE.equals(
                context.state().get("createRequested"))) {

            return JobStepResult.recoveryRequired(
                    "Machine creation request is unavailable");
        }

        String operationId =
                context.getStateString(
                        InstaboxRecreationConstants
                                .CREATE_OPERATION_ID);

        String replacementMachineId =
                stateService.getReplacementMachineId(context);

        try {

            // =============================================
            // POLL ASYNCHRONOUS CREATE OPERATION
            // =============================================

            if (replacementMachineId == null) {

                if (operationId == null) {

                    return JobStepResult.recoveryRequired(
                            "Replacement machine ID and "
                                    + "operation ID are unavailable");
                }

                JsonNode operation =
                        lifecycleService.getOperation(
                                context,
                                operationId);

                var status =
                        lifecycleService.getOperationStatus(
                                operation);

                if (status ==
                        InstaboxRecreationLifecycleService
                                .OperationStatus.FAILED) {

                    return JobStepResult.recoveryRequired(
                            "Provider machine creation failed");
                }

                replacementMachineId =
                        lifecycleService.extractCreatedMachineId(
                                operation);

                if (replacementMachineId == null) {

                    return JobStepResult.waiting(
                            Duration.ofSeconds(10),
                            "Waiting for replacement machine ID");
                }

                stateService.recordReplacementMachine(
                        context,
                        replacementMachineId);
            }

            // =============================================
            // VERIFY REPLACEMENT EXISTS
            // =============================================

            var machineResponse =
                    lifecycleService.findMachine(
                            context,
                            replacementMachineId);

            Map<String, Object> state = Map.of(

                    InstaboxRecreationConstants.NEW_MACHINE_ID,
                    replacementMachineId,

                    "replacementIdentified", true);

            if (machineResponse.isEmpty()) {

                return lifecycleService.waiting(

                        "Waiting for replacement machine availability",

                        state,

                        operationId);
            }

            JsonNode machine = machineResponse.get();

            // =============================================
            // VERIFY MACHINE IDENTITY
            // =============================================

            String remoteMachineId = machine
                    .path("id")
                    .asText("");

            if (!replacementMachineId.equals(
                    remoteMachineId)) {

                return lifecycleService.recoveryRequired(

                        "Replacement machine identity mismatch",

                        state,

                        operationId);
            }

            // =============================================
            // CHECK RUNTIME READINESS
            // =============================================

            if (!lifecycleService.isMachineReady(machine)) {

                return lifecycleService.waiting(

                        "Waiting for replacement runtime readiness",

                        state,

                        operationId);
            }

            // =============================================
            // MACHINE READY
            // =============================================

            context.logger().info(
                    "Replacement machine runtime is ready");

            return lifecycleService.success(

                    "Replacement machine is running and ready",

                    Map.of(

                            InstaboxRecreationConstants.NEW_MACHINE_ID,
                            replacementMachineId,

                            "replacementIdentified", true,

                            "machineReady", true),

                    operationId);

        } catch (RestClientException exception) {

            return JobStepResult.waiting(
                    Duration.ofSeconds(15),
                    "Replacement machine status is temporarily unavailable");
        }
    }

    @Override
    public JobStepResult recover(JobContext context) {

        return execute(context);
    }
}