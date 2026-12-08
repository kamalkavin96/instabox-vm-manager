package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;

import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;

import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationPortService;

import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.instabox.jobs.recreation.model.InstaboxPortSnapshot;

import com.kamalkavin96.backend.jobengine.core.JobContext;

import com.kamalkavin96.backend.jobengine.core.JobStepHandler;

import com.kamalkavin96.backend.jobengine.core.JobStepResult;

import com.kamalkavin96.backend.jobengine.enums.JobStepOutcome;

import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RestorePortsStep implements JobStepHandler {

    private static final String PORT_DISPATCH_ATTEMPT =
            "portDispatchAttempt";

    private static final String PORT_DISPATCH_NUMBER =
            "portDispatchNumber";

    private static final Duration POLLING_INTERVAL =
            Duration.ofSeconds(5);

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationPortService portService;

    // =====================================================
    // EXECUTE
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        try {

            return restore(context);

        } catch (JobEngineException exception) {

            context.logger().warn(
                    "Port restoration requires attention: "
                            + exception.getErrorCode());

            return JobStepResult.recoveryRequired(
                    "Port restoration requires attention: "
                            + exception.getErrorCode());

        } catch (RestClientException exception) {

            context.logger().warn(
                    "Provider port status is temporarily unavailable");

            return JobStepResult.waiting(
                    Duration.ofSeconds(10),
                    "Waiting for provider port status");
        }
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        context.logger().info(
                "Reconciling replacement machine ports");

        return execute(context);
    }

    // =====================================================
    // RESTORE PORTS
    // =====================================================

    private JobStepResult restore(JobContext context) {

        // =================================================
        // CHECK RESTORATION OPTION
        // =================================================

        if (!context.getInputBoolean(
                "restorePorts",
                true)) {

            return JobStepResult.builder()

                    .outcome(JobStepOutcome.SKIPPED)

                    .message(
                            "Port restoration was not requested")

                    .stateUpdates(
                            Map.of(
                                    InstaboxRecreationConstants
                                            .PORT_RESTORATION_SKIPPED,
                                    true))

                    .build();
        }

        // =================================================
        // VALIDATE MACHINE READINESS
        // =================================================

        if (!Boolean.TRUE.equals(
                context.state().get("machineReady"))) {

            return JobStepResult.recoveryRequired(
                    "Replacement machine is not ready");
        }

        if (!Boolean.TRUE.equals(
                context.state().get("backupCompleted"))) {

            return JobStepResult.recoveryRequired(
                    "Original machine backup is unavailable");
        }

        stateService.updateStatus(

                context,

                InstaboxRecreationStatus.RESTORING_PORTS);

        // =================================================
        // READ ORIGINAL PORT CONFIGURATION
        // =================================================

        List<InstaboxPortSnapshot> originalPorts =
                portService.getOriginalPorts(context);

        if (originalPorts.isEmpty()) {

            context.logger().info(
                    "Original machine has no ports to restore");

            return completed(List.of());
        }

        // =================================================
        // FETCH CURRENT REPLACEMENT PORTS
        // =================================================

        var replacementPorts =
                portService.getReplacementPorts(context);

        List<Map<String, Object>> restoredPorts =
                new ArrayList<>();

        // =================================================
        // RECONCILE EACH PORT
        // =================================================

        for (InstaboxPortSnapshot original : originalPorts) {

            var existingPort =
                    portService.findPort(

                            replacementPorts,

                            original.portNumber());

            // =============================================
            // PORT ALREADY EXISTS
            // =============================================

            if (existingPort.isPresent()) {

                var actual = existingPort.get();

                portService.verifyPort(
                        original,
                        actual);

                restoredPorts.add(

                        portService.createPortMapping(
                                original,
                                actual));

                continue;
            }

            // =============================================
            // PORT IS MISSING
            // =============================================

            return restoreMissingPort(

                    context,

                    original,

                    restoredPorts);
        }

        // =================================================
        // ALL PORTS VERIFIED
        // =================================================

        context.logger().info(
                "All replacement machine ports verified");

        return completed(restoredPorts);
    }

    // =====================================================
    // RESTORE ONE MISSING PORT
    // =====================================================

    private JobStepResult restoreMissingPort(
            JobContext context,
            InstaboxPortSnapshot original,
            List<Map<String, Object>> restoredPorts) {

        int portNumber =
                original.portNumber();

        String pendingPort =
                context.getStateString(
                        InstaboxRecreationConstants
                                .PENDING_PORT_NUMBER);

        String dispatchPort =
                context.getStateString(
                        PORT_DISPATCH_NUMBER);

        // =================================================
        // CHECK PREVIOUS UNCERTAIN DISPATCH
        // =================================================

        if (Objects.equals(
                dispatchPort,
                String.valueOf(portNumber))) {

            return waiting(

                    "Waiting for previously requested port "
                            + portNumber,

                    progressState(
                            restoredPorts,
                            portNumber));
        }

        // =================================================
        // CHECK PROVIDER CREATION SUPPORT
        // =================================================

        if (!portService.isPortCreationContractVerified()) {

            return JobStepResult.recoveryRequired(
                    "Provider port creation contract is not verified");
        }

        // =================================================
        // PREPARE PORT CHECKPOINT
        // =================================================

        if (!Objects.equals(
                pendingPort,
                String.valueOf(portNumber))) {

            context.logger().info(
                    "Preparing restoration of port "
                            + portNumber);

            return waiting(

                    "Preparing port restoration",

                    progressState(
                            restoredPorts,
                            portNumber));
        }

        /*
         * Persisting a dispatch marker in JobStepResult and
         * performing the POST in the same execution is not
         * atomic.
         *
         * Until provider idempotency or a durable dispatch
         * protocol is available, stop before the POST.
         *
         * This prevents duplicate or unauthorized port
         * creation after an uncertain request.
         */

        Map<String, Object> state =
                progressState(
                        restoredPorts,
                        portNumber);

        state.put(
                PORT_DISPATCH_NUMBER,
                portNumber);

        state.put(
                PORT_DISPATCH_ATTEMPT,
                context.attemptNumber());

        return JobStepResult.builder()

                .outcome(JobStepOutcome.RECOVERY_REQUIRED)

                .errorCode(
                        "PORT_DISPATCH_PROTOCOL_REQUIRED")

                .message(
                        "Verified port dispatch protocol is required")

                .stateUpdates(state)

                .build();
    }

    // =====================================================
    // BUILD PARTIAL PROGRESS
    // =====================================================

    private Map<String, Object> progressState(
            List<Map<String, Object>> restoredPorts,
            int pendingPortNumber) {

        Map<String, Object> state =
                new LinkedHashMap<>();

        state.put(

                InstaboxRecreationConstants
                        .PORT_RESTORATION_STARTED,

                true);

        state.put(

                InstaboxRecreationConstants
                        .PENDING_PORT_NUMBER,

                pendingPortNumber);

        state.put(

                InstaboxRecreationConstants
                        .RESTORED_PORT_COUNT,

                restoredPorts.size());

        state.put(

                InstaboxRecreationConstants
                        .RESTORED_PORTS,

                List.copyOf(restoredPorts));

        return state;
    }

    // =====================================================
    // WAITING RESULT
    // =====================================================

    private JobStepResult waiting(
            String message,
            Map<String, Object> state) {

        return JobStepResult.builder()

                .outcome(JobStepOutcome.WAITING)

                .message(message)

                .stateUpdates(state)

                .nextExecutionAt(
                        Instant.now().plus(
                                POLLING_INTERVAL))

                .build();
    }

    // =====================================================
    // COMPLETED RESULT
    // =====================================================

    private JobStepResult completed(
            List<Map<String, Object>> restoredPorts) {

        Map<String, Object> state =
                new LinkedHashMap<>();

        state.put(

                InstaboxRecreationConstants
                        .PORTS_RESTORED,

                true);

        state.put(

                InstaboxRecreationConstants
                        .RESTORED_PORT_COUNT,

                restoredPorts.size());

        state.put(

                InstaboxRecreationConstants
                        .RESTORED_PORTS,

                List.copyOf(restoredPorts));

        // Reset pending markers.

        state.put(
                InstaboxRecreationConstants
                        .PENDING_PORT_NUMBER,
                "");

        state.put(
                PORT_DISPATCH_NUMBER,
                "");

        state.put(
                PORT_DISPATCH_ATTEMPT,
                0);

        return JobStepResult.success(
                state,
                state);
    }
}