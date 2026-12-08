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

@Component
@RequiredArgsConstructor
public class WaitForDeletionStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationLifecycleService lifecycleService;

    @Override
    public JobStepResult execute(JobContext context) {

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.WAITING_FOR_DELETION);

        String oldMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        if (!Boolean.TRUE.equals(
                context.state().get("deleteRequested"))) {

            return JobStepResult.recoveryRequired(
                    "Delete request has not been recorded");
        }

        try {

            // =============================================
            // VERIFY OLD MACHINE NO LONGER EXISTS
            // =============================================

            if (lifecycleService.findMachine(
                    context,
                    oldMachineId).isEmpty()) {

                context.logger().info(
                        "Old machine deletion verified");

                return JobStepResult.success(

                        Map.of("deleted", true),

                        Map.of("oldMachineDeleted", true));
            }

            // =============================================
            // CHECK PROVIDER OPERATION
            // =============================================

            String operationId =
                    context.getStateString(
                            InstaboxRecreationConstants
                                    .DELETE_OPERATION_ID);

            if (operationId != null) {

                var operation =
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
                            "Provider deletion operation failed");
                }
            }

            // Even if operation reports success,
            // verify that the machine is actually absent.

            return JobStepResult.waiting(
                    Duration.ofSeconds(10),
                    "Waiting for old machine deletion");

        } catch (RestClientException exception) {

            return JobStepResult.waiting(
                    Duration.ofSeconds(15),
                    "Provider deletion status is temporarily unavailable");
        }
    }

    @Override
    public JobStepResult recover(JobContext context) {

        return execute(context);
    }
}