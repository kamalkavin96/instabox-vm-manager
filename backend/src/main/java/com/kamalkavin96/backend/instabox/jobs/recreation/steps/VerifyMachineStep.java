package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;

import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxPackageInstallationService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationSshService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationVerificationService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class VerifyMachineStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxRecreationVerificationService verificationService;

    private final InstaboxRecreationSshService sshService;

    private final InstaboxPackageInstallationService packageService;

    // =====================================================
    // EXECUTE
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        try {

            return verify(context);

        } catch (JobEngineException exception) {

            context.logger().warn(

                    "Final machine verification requires attention: "

                            + exception.getErrorCode());

            return JobStepResult.recoveryRequired(

                    "Final machine verification requires attention: "

                            + exception.getErrorCode());

        } catch (IOException exception) {

            if (Thread.currentThread().isInterrupted()
                    || context.isDeadlineExceeded()) {

                return JobStepResult.recoveryRequired(

                        "Final SSH verification was interrupted");
            }

            return JobStepResult.waiting(

                    Duration.ofSeconds(10),

                    "Waiting for final SSH verification");
        }
    }

    // =====================================================
    // VERIFY REPLACEMENT MACHINE
    // =====================================================

    private JobStepResult verify(
            JobContext context) throws IOException {

        stateService.assertExecutionOwnership(context);

        if (!Boolean.TRUE.equals(

                context.state().get(
                        InstaboxRecreationConstants.DATABASE_UPDATED))) {

            return JobStepResult.recoveryRequired(

                    "Replacement machine database update is incomplete");
        }

        stateService.updateStatus(

                context,

                InstaboxRecreationStatus.VERIFYING);

        context.logger().info(
                "Starting final replacement machine verification");

        // =================================================
        // VERIFY DATABASE MACHINE ID
        // =================================================

        String newMachineId =
                context.requireStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        var localMachine =
                stateService.getMachine(context);

        if (!Objects.equals(

                localMachine.getMachineId(),

                newMachineId)) {

            return JobStepResult.recoveryRequired(

                    "Database machine identity does not match replacement");
        }

        if (!Objects.equals(

                localMachine.getActiveJobId(),

                context.jobId())) {

            return JobStepResult.recoveryRequired(

                    "Machine recreation ownership is invalid");
        }

        // =================================================
        // VERIFY GENERATION
        // =================================================

        String expectedGeneration =
                context.getStateString(
                        InstaboxRecreationConstants.MACHINE_GENERATION);

        if (!Objects.equals(

                String.valueOf(localMachine.getGeneration()),

                expectedGeneration)) {

            return JobStepResult.recoveryRequired(

                    "Replacement machine generation does not match");
        }

        // =================================================
        // VERIFY PROVIDER MACHINE
        // =================================================

        var remoteMachine =
                verificationService.getReplacementMachine(
                        context);

        if (!Objects.equals(

                remoteMachine.getMachineId(),

                localMachine.getMachineId())) {

            return JobStepResult.recoveryRequired(

                    "Provider machine identity verification failed");
        }

        context.logger().info(
                "Replacement machine identity verified");

        // =================================================
        // VERIFY PORTS
        // =================================================

        var ports =
                verificationService.getReplacementPorts(
                        context);

        verificationService.verifyRestoredPorts(

                context,

                ports);

        context.logger().info(
                "Replacement port configuration verified");

        // =================================================
        // VERIFY SSH
        // =================================================

        if (context.getInputBoolean(
                "configureSsh",
                true)) {

            var connection =
                    sshService.ensureConnection(context);

            if (!connection.connected()) {

                return JobStepResult.waiting(

                        Duration.ofSeconds(10),

                        "Waiting for final SSH connection");
            }

            if (!sshService.verifyConnection(context)) {

                return JobStepResult.waiting(

                        Duration.ofSeconds(10),

                        "Waiting for final SSH command verification");
            }

            context.logger().info(
                    "Replacement SSH connection verified");
        }

        // =================================================
        // VERIFY INSTALLED PACKAGES
        // =================================================

        var packages =
                packageService.getRequestedPackages(
                        context);

        if (!packages.isEmpty()) {

            var missing =
                    packageService.findMissingPackages(

                            context,

                            packages);

            if (!missing.isEmpty()) {

                context.logger().warn(

                        "Missing packages during final verification: "

                                + missing);

                return JobStepResult.recoveryRequired(

                        "Requested Linux packages are missing");
            }

            context.logger().info(
                    "Requested Linux packages verified");
        }

        // =================================================
        // VERIFICATION COMPLETED
        // =================================================

        stateService.assertExecutionOwnership(context);

        Map<String, Object> state = Map.of(

                InstaboxRecreationConstants.MACHINE_VERIFIED,

                true,

                InstaboxRecreationConstants.MACHINE_VERIFIED_AT,

                Instant.now().toString(),

                "verifiedMachineId",

                newMachineId,

                "verifiedGeneration",

                localMachine.getGeneration(),

                "verifiedPortCount",

                ports.size(),

                "verifiedPackageCount",

                packages.size()
        );

        context.logger().info(
                "Replacement machine verification completed");

        return JobStepResult.success(

                state,

                state);
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        return execute(context);
    }
}