package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationSshProperties;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationSshService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ConfigureSshStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationSshService sshService;

    private final InstaboxRecreationSshProperties properties;

    @Override
    public JobStepResult execute(JobContext context) {

        // =================================================
        // CHECK WHETHER SSH IS REQUESTED
        // =================================================

        if (!context.getInputBoolean(
                "configureSsh",
                true)) {

            return JobStepResult.skipped(
                    "SSH configuration was not requested");
        }

        // =================================================
        // VERIFY MACHINE READINESS
        // =================================================

        if (!Boolean.TRUE.equals(
                context.state().get("machineReady"))) {

            return JobStepResult.recoveryRequired(
                    "Replacement machine is not ready");
        }

        stateService.updateStatus(

                context,

                InstaboxRecreationStatus.CONFIGURING_SSH);

        try {

            // =============================================
            // REGISTER OR REUSE CONNECTION
            // =============================================

            var status =
                    sshService.ensureConnection(context);

            if (!status.connected()) {

                return waiting(
                        "Waiting for replacement SSH connection");
            }

            // =============================================
            // VERIFY ACTUAL COMMAND EXECUTION
            // =============================================

            if (!sshService.verifyConnection(context)) {

                return waiting(
                        "SSH connection verification is incomplete");
            }

            String machineId =
                    sshService.requireReplacementMachineId(
                            context);

            context.logger().info(
                    "Replacement SSH connection verified");

            // =============================================
            // PERSIST VERIFIED SSH STATE
            // =============================================

            Map<String, Object> state = Map.of(

                    "sshConfigured", true,

                    "sshVerified", true,

                    "sshVmId", machineId
            );

            return JobStepResult.success(
                    state,
                    state);

        } catch (JobEngineException exception) {

            if ("REPLACEMENT_SSH_CONFIG_REQUIRED".equals(
                    exception.getErrorCode())) {

                return waiting(
                        "Waiting for verified replacement SSH configuration");
            }

            return JobStepResult.recoveryRequired(
                    "SSH configuration requires attention: "
                            + exception.getErrorCode());

        } catch (IOException exception) {

            if (Thread.currentThread().isInterrupted()
                    || context.isDeadlineExceeded()) {

                return JobStepResult.recoveryRequired(
                        "SSH verification was interrupted");
            }

            return waiting(
                    "SSH connection is temporarily unavailable");
        }
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        // Reuse the existing registration and verify it again.

        return execute(context);
    }

    // =====================================================
    // POLLING
    // =====================================================

    private JobStepResult waiting(String message) {

        return JobStepResult.waiting(

                Duration.ofSeconds(
                        Math.max(
                                1,
                                properties.getPollingIntervalSeconds())),

                message);
    }
}