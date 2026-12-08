package com.kamalkavin96.backend.instabox.jobs.recreation.steps;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxPackageInstallationService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationConstants;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationPortService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationSshService;
import com.kamalkavin96.backend.instabox.jobs.recreation.InstaboxRecreationStateService;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Component
@RequiredArgsConstructor
public class PreflightValidationStep implements JobStepHandler {

    private final InstaboxRecreationStateService stateService;

    private final InstaboxMachinesApiClient machinesApiClient;

    private final InstaboxRecreationPortService portService;

    private final InstaboxRecreationSshService sshService;

    private final InstaboxPackageInstallationService packageService;

    // =====================================================
    // EXECUTE PREFLIGHT VALIDATION
    // =====================================================

    @Override
    public JobStepResult execute(JobContext context) {

        stateService.assertExecutionOwnership(context);

        stateService.updateStatus(
                context,
                InstaboxRecreationStatus.PREFLIGHT_CHECK);

        context.logger().info(
                "Starting machine recreation preflight");

        try {

            return validate(context);

        } catch (JobEngineException exception) {

            context.logger().warn(
                    "Preflight validation requires attention: "
                            + exception.getErrorCode());

            return JobStepResult.recoveryRequired(
                    "Preflight validation requires attention: "
                            + exception.getErrorCode());
        }
    }

    // =====================================================
    // PREFLIGHT VALIDATION WORKFLOW
    // =====================================================

    private JobStepResult validate(JobContext context) {

        // =================================================
        // VALIDATE DELETION CONFIRMATION
        // =================================================

        if (!Boolean.TRUE.equals(
                context.input().get("confirmDeletion"))) {

            return JobStepResult.failure(
                    "DELETION_CONFIRMATION_REQUIRED",
                    "Machine deletion must be explicitly confirmed");
        }

        // =================================================
        // VALIDATE BACKUP
        // =================================================

        if (!Boolean.TRUE.equals(
                context.state().get("backupCompleted"))) {

            return JobStepResult.failure(
                    "CONFIGURATION_BACKUP_REQUIRED",
                    "Machine configuration backup is required");
        }

        Object configuration = context.state().get(
                InstaboxRecreationConstants.MACHINE_CONFIGURATION);

        if (!(configuration instanceof Map<?, ?> config)
                || config.isEmpty()) {

            return JobStepResult.failure(
                    "INVALID_CONFIGURATION_BACKUP",
                    "Machine configuration backup is unavailable");
        }

        context.logger().info(
                "Machine configuration backup validated");

        // =================================================
        // VALIDATE MACHINE IDENTITY
        // =================================================

        var machine = stateService.getMachine(context);

        String oldMachineId = context.requireStateString(
                InstaboxRecreationConstants.OLD_MACHINE_ID);

        if (!Objects.equals(
                machine.getMachineId(),
                oldMachineId)) {

            return JobStepResult.recoveryRequired(
                    "Machine identity changed after configuration backup");
        }

        if (!Objects.equals(
                machine.getOrganizationId(),
                context.accountId())) {

            return JobStepResult.recoveryRequired(
                    "Machine organization does not match job organization");
        }

        context.logger().info(
                "Machine identity validated");

        // =================================================
        // VALIDATE MACHINE TEMPLATE
        // =================================================

        if (machine.getTemplateId() == null
                || machine.getTemplateId().isBlank()) {

            return JobStepResult.failure(
                    "MACHINE_TEMPLATE_MISSING",
                    "Machine template is required for recreation");
        }

        context.logger().info(
                "Machine template validated");

        // =================================================
        // VALIDATE PROVIDER CONNECTIVITY
        // =================================================

        String apiKey = stateService.getApiKey(context);

        JsonNode remoteMachine = machinesApiClient.getMachine(
                oldMachineId,
                apiKey);

        if (remoteMachine == null
                || remoteMachine.isNull()
                || !remoteMachine.isObject()) {

            return JobStepResult.failure(
                    "INVALID_PROVIDER_RESPONSE",
                    "Unable to validate remote machine");
        }

        if (!oldMachineId.equals(
                remoteMachine.path("id").asText(""))) {

            return JobStepResult.recoveryRequired(
                    "Remote machine identity does not match backup");
        }

        context.logger().info(
                "Provider machine connectivity validated");

        // =================================================
        // CHECK KNOWN COOLDOWN
        // =================================================

        OffsetDateTime cooldownUntil =
                machine.getCooldownUntil();

        if (cooldownUntil != null
                && cooldownUntil.isAfter(
                        OffsetDateTime.now())) {

            context.logger().info(
                    "Machine has an active recorded cooldown");

            return JobStepResult.waiting(
                    Duration.ofSeconds(15),
                    "Waiting for machine cooldown");
        }

        // =================================================
        // CHECK PERSISTENT STORAGE
        // =================================================

        if (Boolean.TRUE.equals(
                machine.getStoragePersistent())) {

            return JobStepResult.recoveryRequired(
                    "Persistent storage detected. "
                            + "A verified storage backup and restoration "
                            + "procedure is required before recreation");
        }

        if (machine.getStoragePersistent() == null) {

            return JobStepResult.recoveryRequired(
                    "Machine storage persistence could not be verified");
        }

        context.logger().info(
                "Recorded persistent storage configuration validated");

        // =================================================
        // VALIDATE SSH CONFIGURATION
        // =================================================

        boolean configureSsh =
                context.getInputBoolean(
                        "configureSsh",
                        true);

        if (configureSsh) {

            context.logger().info(
                    "Validating recreation SSH configuration");

            sshService.validateConfiguration();

            context.logger().info(
                    "Local SSH configuration validated");

        } else {

            context.logger().info(
                    "SSH configuration was not requested");
        }

        // =================================================
        // VALIDATE REQUESTED LINUX PACKAGES
        // =================================================

        var packages =
                packageService.getRequestedPackages(context);

        if (!packages.isEmpty()) {

            if (!configureSsh) {

                return JobStepResult.failure(
                        "INVALID_PACKAGE_INSTALLATION_CONFIGURATION",
                        "SSH must be enabled when packages are requested");
            }

            context.logger().info(
                    "Requested Linux packages validated: "
                            + packages.size());

        } else {

            context.logger().info(
                    "No Linux packages requested");
        }

        // =================================================
        // VALIDATE PORT RESTORATION
        // =================================================

        boolean restorePorts =
                context.getInputBoolean(
                        "restorePorts",
                        true);

        if (restorePorts) {

            context.logger().info(
                    "Validating original machine port configuration");

            var originalPorts =
                    portService.getOriginalPorts(context);

            context.logger().info(
                    "Original machine port count: "
                            + originalPorts.size());

            if (!originalPorts.isEmpty()
                    && !portService
                            .isPortCreationContractVerified()) {

                return JobStepResult.recoveryRequired(
                        "Original machine ports cannot be safely "
                                + "restored until provider port creation "
                                + "is verified");
            }

            context.logger().info(
                    "Port restoration preflight validated");

        } else {

            context.logger().info(
                    "Port restoration was not requested");
        }

        // =================================================
        // CHECK PROVIDER CREATION CONTRACT
        // =================================================

        /*
         * IMPORTANT:
         *
         * Before allowing deletion, verify:
         *
         * 1. Account quota.
         * 2. Free-machine creation eligibility.
         * 3. Template availability.
         * 4. Valid create-machine request.
         * 5. Provider idempotency support.
         * 6. Replacement machine reconciliation.
         * 7. Port restoration support.
         * 8. Replacement SSH provisioning.
         * 9. Port creation dispatch protocol.
         * 10. Storage and application data recovery.
         *
         * These checks require the actual InstaBox
         * API contracts and recovery procedures.
         */

        context.logger().warn(
                "Local preflight passed. "
                        + "Provider creation eligibility is not verified");

        // Fail closed until provider validation is implemented.

        return JobStepResult.recoveryRequired(
                "Provider creation eligibility and recreation "
                        + "contracts must be verified before deletion");
    }

    // =====================================================
    // RECOVERY
    // =====================================================

    @Override
    public JobStepResult recover(JobContext context) {

        context.logger().info(
                "Revalidating machine recreation preflight");

        return execute(context);
    }
}