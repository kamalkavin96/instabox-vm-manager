package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.instabox.jobs.recreation.steps.BackupConfigurationStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.ConfigureSshStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.CreateNewMachineStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.DeleteOldMachineStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.InstallPackagesStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.PreflightValidationStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.RestorePortsStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.ValidateMachineStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.WaitForDeletionStep;
import com.kamalkavin96.backend.instabox.jobs.recreation.steps.WaitForMachineReadyStep;

import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobHandler;
import com.kamalkavin96.backend.jobengine.core.JobRetryPolicy;
import com.kamalkavin96.backend.jobengine.core.JobStepDefinition;
import com.kamalkavin96.backend.jobengine.core.JobStepHandler;
import com.kamalkavin96.backend.jobengine.core.JobStepResult;
import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;
import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class InstaboxMachineRecreationJob implements JobHandler {

        private static final String JOB_TYPE = "instabox.machine.recreate";

        private static final String PROVIDER = "instabox";

        private static final int JOB_VERSION = 1;

        private static final int MAX_PACKAGES = 100;

        private static final Pattern PACKAGE_NAME_PATTERN = Pattern.compile("^[a-z0-9][a-z0-9.+-]{0,99}$");

        // =====================================================
        // STEP HANDLERS
        // =====================================================

        private final ValidateMachineStep validateMachineStep;

        private final BackupConfigurationStep backupConfigurationStep;

        private final PreflightValidationStep preflightValidationStep;

        private final DeleteOldMachineStep deleteOldMachineStep;

        private final WaitForDeletionStep waitForDeletionStep;

        private final CreateNewMachineStep createNewMachineStep;

        private final WaitForMachineReadyStep waitForMachineReadyStep;

        private final ConfigureSshStep configureSshStep;

        private final InstallPackagesStep installPackagesStep;

        private final RestorePortsStep restorePortsStep;

        // =====================================================
        // CONFIGURATION AND SERVICES
        // =====================================================

        private final InstaboxRecreationSshProperties sshProperties;

        private final InstaboxRecreationSshService sshService;

        // =====================================================
        // JOB DEFINITION
        // =====================================================

        @Override
        public JobDefinition getDefinition() {

                return JobDefinition.builder()

                                .jobType(JOB_TYPE)

                                .version(JOB_VERSION)

                                .displayName("InstaBox Machine Recreation")

                                .description(
                                                "Recreate an existing InstaBox machine "
                                                                + "and restore its configuration")

                                .provider(PROVIDER)

                                .category("MACHINE_LIFECYCLE")

                                .executionType(JobExecutionType.SEQUENTIAL)

                                .resourceLockRequired(true)

                                // Enable only after completing all phases.
                                .enabled(false)

                                .steps(List.of(

                                                // =================================
                                                // PHASE 8.3 - VALIDATION AND BACKUP
                                                // =================================

                                                step(
                                                                "VALIDATE_MACHINE",
                                                                "Validate Machine",
                                                                5,
                                                                30,
                                                                60,
                                                                JobRecoveryStrategy.RETRY_SAFE,
                                                                validateMachineStep),

                                                step(
                                                                "BACKUP_CONFIGURATION",
                                                                "Backup Configuration",
                                                                5,
                                                                60,
                                                                120,
                                                                JobRecoveryStrategy.RETRY_SAFE,
                                                                backupConfigurationStep),

                                                step(
                                                                "PREFLIGHT_VALIDATION",
                                                                "Preflight Validation",
                                                                5,
                                                                30,
                                                                120,
                                                                JobRecoveryStrategy.RETRY_SAFE,
                                                                preflightValidationStep),

                                                // =================================
                                                // PHASE 8.4 - MACHINE LIFECYCLE
                                                // =================================

                                                step(
                                                                "DELETE_OLD_MACHINE",
                                                                "Delete Old Machine",
                                                                10,
                                                                60,
                                                                300,
                                                                JobRecoveryStrategy.RECONCILE,
                                                                deleteOldMachineStep),

                                                step(
                                                                "WAIT_FOR_DELETION",
                                                                "Wait for Machine Deletion",
                                                                5,
                                                                30,
                                                                600,
                                                                JobRecoveryStrategy.RETRY_SAFE,
                                                                waitForDeletionStep),

                                                step(
                                                                "CREATE_NEW_MACHINE",
                                                                "Create Replacement Machine",
                                                                20,
                                                                60,
                                                                600,
                                                                JobRecoveryStrategy.RECONCILE,
                                                                createNewMachineStep),

                                                step(
                                                                "WAIT_FOR_MACHINE_READY",
                                                                "Wait for Machine Ready",
                                                                15,
                                                                30,
                                                                900,
                                                                JobRecoveryStrategy.RETRY_SAFE,
                                                                waitForMachineReadyStep),

                                                // =================================
                                                // PHASE 8.5 - SSH AND PACKAGES
                                                // =================================

                                                step(
                                                                "CONFIGURE_SSH",
                                                                "Configure and Verify SSH Connection",
                                                                10,
                                                                60,
                                                                300,
                                                                JobRecoveryStrategy.RECONCILE,
                                                                configureSshStep),

                                                step(
                                                                "INSTALL_PACKAGES",
                                                                "Install Required Linux Packages",
                                                                10,
                                                                600,
                                                                1200,
                                                                JobRecoveryStrategy.RECONCILE,
                                                                installPackagesStep),

                                                // =================================
                                                // PHASE 8.6 - PORT RESTORATION
                                                // =================================

                                                step(
                                                                "RESTORE_PORTS",
                                                                "Restore and Verify Machine Ports",
                                                                5,
                                                                60,
                                                                300,
                                                                JobRecoveryStrategy.RECONCILE,
                                                                restorePortsStep),

                                                // =================================
                                                // PHASE 8.7 - DATABASE UPDATE
                                                // =================================

                                                step(
                                                                "UPDATE_DATABASE",
                                                                "Update Machine Database",
                                                                5,
                                                                30,
                                                                120,
                                                                JobRecoveryStrategy.RETRY_SAFE),

                                                step(
                                                                "VERIFY_MACHINE",
                                                                "Verify Replacement Machine",
                                                                5,
                                                                60,
                                                                300,
                                                                JobRecoveryStrategy.RETRY_SAFE)))

                                .build();
        }

        // =====================================================
        // SUBMISSION VALIDATION
        // =====================================================

        @Override
        public void validateSubmission(JobSubmission submission) {

                if (submission == null) {

                        throw new JobEngineException(
                                        "INVALID_JOB_SUBMISSION",
                                        "Job submission is required");
                }

                Map<String, Object> input = submission.input();

                if (input == null) {

                        throw new JobEngineException(
                                        "INVALID_JOB_INPUT",
                                        "Recreation job input is required");
                }

                validateDeletionConfirmation(input);

                Long internalMachineId = validateMachineId(submission.resourceId());

                validateOrganizationId(submission.accountId());

                validateResourceLock(
                                submission,
                                internalMachineId);

                boolean configureSsh = getBooleanInput(
                                input,
                                "configureSsh",
                                true);

                // Validate restorePorts input type.

                getBooleanInput(
                                input,
                                "restorePorts",
                                true);

                validatePackages(
                                input,
                                configureSsh);

                validateSshConfiguration(configureSsh);
        }

        // =====================================================
        // VALIDATE DELETION CONFIRMATION
        // =====================================================

        private void validateDeletionConfirmation(
                        Map<String, Object> input) {

                if (!Boolean.TRUE.equals(
                                input.get("confirmDeletion"))) {

                        throw new JobEngineException(
                                        "DELETION_CONFIRMATION_REQUIRED",
                                        "Machine deletion must be explicitly confirmed");
                }
        }

        // =====================================================
        // VALIDATE INTERNAL MACHINE ID
        // =====================================================

        private Long validateMachineId(String resourceId) {

                if (resourceId == null
                                || resourceId.isBlank()) {

                        throw new JobEngineException(
                                        "INVALID_MACHINE_ID",
                                        "Internal machine ID is required");
                }

                Long internalMachineId;

                try {

                        internalMachineId = Long.valueOf(resourceId);

                } catch (NumberFormatException exception) {

                        throw new JobEngineException(
                                        "INVALID_MACHINE_ID",
                                        "Internal machine ID must be numeric");
                }

                if (internalMachineId <= 0) {

                        throw new JobEngineException(
                                        "INVALID_MACHINE_ID",
                                        "Internal machine ID must be positive");
                }

                return internalMachineId;
        }

        // =====================================================
        // VALIDATE ORGANIZATION ID
        // =====================================================

        private void validateOrganizationId(
                        String organizationId) {

                if (organizationId == null
                                || organizationId.isBlank()) {

                        throw new JobEngineException(
                                        "INVALID_ORGANIZATION_ID",
                                        "Organization ID is required");
                }
        }

        // =====================================================
        // VALIDATE RESOURCE LOCK
        // =====================================================

        private void validateResourceLock(
                        JobSubmission submission,
                        Long internalMachineId) {

                String expectedLockKey = InstaboxRecreationConstants.resourceLockKey(

                                submission.accountId(),

                                internalMachineId);

                if (!expectedLockKey.equals(
                                submission.resourceLockKey())) {

                        throw new JobEngineException(
                                        "INVALID_RESOURCE_LOCK",
                                        "Invalid machine recreation resource lock");
                }
        }

        // =====================================================
        // VALIDATE REQUESTED PACKAGES
        // =====================================================

        private void validatePackages(
                        Map<String, Object> input,
                        boolean configureSsh) {

                Object value = input.get("packages");

                if (value == null) {

                        return;
                }

                if (!(value instanceof List<?> packages)) {

                        throw new JobEngineException(
                                        "INVALID_PACKAGE_LIST",
                                        "Packages must be provided as a list");
                }

                if (packages.isEmpty()) {

                        return;
                }

                if (!configureSsh) {

                        throw new JobEngineException(
                                        "INVALID_PACKAGE_INSTALLATION_CONFIGURATION",
                                        "SSH must be enabled when packages are requested");
                }

                if (packages.size() > MAX_PACKAGES) {

                        throw new JobEngineException(
                                        "PACKAGE_LIMIT_EXCEEDED",
                                        "A maximum of "
                                                        + MAX_PACKAGES
                                                        + " packages is supported");
                }

                for (Object item : packages) {

                        if (!(item instanceof String packageName)) {

                                throw new JobEngineException(
                                                "INVALID_PACKAGE_NAME",
                                                "Package name must be a string");
                        }

                        if (!PACKAGE_NAME_PATTERN
                                        .matcher(packageName)
                                        .matches()) {

                                throw new JobEngineException(
                                                "INVALID_PACKAGE_NAME",
                                                "Invalid Linux package name");
                        }

                        if (sshProperties.getAllowedPackages() == null
                                        || !sshProperties.getAllowedPackages()
                                                        .contains(packageName)) {

                                throw new JobEngineException(
                                                "PACKAGE_NOT_ALLOWED",
                                                "Package is not approved: "
                                                                + packageName);
                        }
                }
        }

        // =====================================================
        // VALIDATE SSH CONFIGURATION
        // =====================================================

        private void validateSshConfiguration(
                        boolean configureSsh) {

                if (!configureSsh) {

                        return;
                }

                // Validate SSH Manager, private key and known_hosts
                // before accepting the recreation job.

                sshService.validateConfiguration();
        }

        // =====================================================
        // BOOLEAN INPUT VALIDATION
        // =====================================================

        private boolean getBooleanInput(
                        Map<String, Object> input,
                        String key,
                        boolean defaultValue) {

                if (!input.containsKey(key)) {

                        return defaultValue;
                }

                Object value = input.get(key);

                if (!(value instanceof Boolean booleanValue)) {

                        throw new JobEngineException(
                                        "INVALID_BOOLEAN_INPUT",
                                        key + " must be a boolean value");
                }

                return booleanValue;
        }

        // =====================================================
        // PLACEHOLDER STEP
        // =====================================================

        private JobStepDefinition step(
                        String stepName,
                        String displayName,
                        int progressWeight,
                        long timeoutSeconds,
                        long maxWaitingSeconds,
                        JobRecoveryStrategy recoveryStrategy) {

                return step(

                                stepName,

                                displayName,

                                progressWeight,

                                timeoutSeconds,

                                maxWaitingSeconds,

                                recoveryStrategy,

                                context -> JobStepResult.failure(

                                                "STEP_NOT_IMPLEMENTED",

                                                "Step is not implemented: "
                                                                + stepName));
        }

        // =====================================================
        // IMPLEMENTED STEP
        // =====================================================

        private JobStepDefinition step(
                        String stepName,
                        String displayName,
                        int progressWeight,
                        long timeoutSeconds,
                        long maxWaitingSeconds,
                        JobRecoveryStrategy recoveryStrategy,
                        JobStepHandler handler) {

                return JobStepDefinition.builder()

                                .stepName(stepName)

                                .displayName(displayName)

                                .progressWeight(progressWeight)

                                .timeout(
                                                Duration.ofSeconds(timeoutSeconds))

                                .maxWaitingDuration(
                                                Duration.ofSeconds(maxWaitingSeconds))

                                .retryPolicy(
                                                JobRetryPolicy.defaults())

                                .recoveryStrategy(recoveryStrategy)

                                .handler(handler)

                                .build();
        }
}