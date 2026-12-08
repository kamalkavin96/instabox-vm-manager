package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.services.InstaboxSynchronizationGuard;

import com.kamalkavin96.backend.jobengine.core.JobLifecycleHandler;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleContext;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
@RequiredArgsConstructor
public class InstaboxRecreationLifecycleHandler
        implements JobLifecycleHandler {

    private final InstaboxMachineRepository machineRepository;

    private final InstaboxSynchronizationGuard synchronizationGuard;

    // =====================================================
    // JOB TYPE
    // =====================================================

    @Override
    public String getJobType() {

        return InstaboxRecreationConstants.JOB_TYPE;
    }

    // =====================================================
    // JOB VERSION
    // =====================================================

    @Override
    public int getJobVersion() {

        return InstaboxRecreationConstants.JOB_VERSION;
    }

    // =====================================================
    // JOB COMPLETED
    // =====================================================

    @Override
    public void onCompleted(
            JobLifecycleContext context) {

        InstaboxMachineEntity machine =
                requireOwnedMachine(context);

        validateCompletion(
                context,
                machine);

        machine.setRecreationStatus(
                InstaboxRecreationStatus.COMPLETED);

        machine.setRecreationCompletedAt(
                OffsetDateTime.now(ZoneOffset.UTC));

        machine.setRecreationError(null);

        machine.setReplacementMachineId(null);

        machine.setActiveJobId(null);

        // Preserve previousMachineId and generation.

        machineRepository.saveAndFlush(machine);

        log.info(
                "Machine recreation finalized. "
                        + "Job: {}, internal ID: {}, generation: {}",
                context.jobId(),
                machine.getId(),
                machine.getGeneration());
    }

    // =====================================================
    // JOB FAILED
    // =====================================================

    @Override
    public void onFailed(
            JobLifecycleContext context) {

        var ownedMachine =
                findOwnedMachine(context);

        if (ownedMachine.isEmpty()) {
            return;
        }

        InstaboxMachineEntity machine =
                ownedMachine.get();

        // Retain protection until the original or replacement
        // machine has been reconciled.

        machine.setRecreationStatus(
                InstaboxRecreationStatus.RECOVERY_REQUIRED);

        machine.setRecreationError(
                createSafeError(
                        context,
                        "Machine recreation failed"));

        machine.setRecreationCompletedAt(null);

        machineRepository.saveAndFlush(machine);

        log.warn(
                "Failed recreation retained for reconciliation. "
                        + "Job: {}, machine: {}",
                context.jobId(),
                machine.getId());
    }

    // =====================================================
    // JOB CANCELLED
    // =====================================================

    @Override
    public void onCancelled(
            JobLifecycleContext context) {

        var ownedMachine =
                findOwnedMachine(context);

        if (ownedMachine.isEmpty()) {
            return;
        }

        InstaboxMachineEntity machine =
                ownedMachine.get();

        /*
         * A cancellation callback alone does not prove that
         * no provider-side mutation has occurred.
         *
         * Retain ownership until cancellation safety has
         * been independently established.
         */

        machine.setRecreationStatus(
                InstaboxRecreationStatus.RECOVERY_REQUIRED);

        machine.setRecreationError(
                "Cancellation requires machine reconciliation");

        machine.setRecreationCompletedAt(null);

        machineRepository.saveAndFlush(machine);

        log.warn(
                "Cancelled recreation retained for reconciliation. "
                        + "Job: {}, machine: {}",
                context.jobId(),
                machine.getId());
    }

    // =====================================================
    // JOB PAUSED
    // =====================================================

    @Override
    public void onPaused(
            JobLifecycleContext context) {

        findOwnedMachine(context)
                .ifPresent(machine -> {

                    machine.setRecreationStatus(
                            InstaboxRecreationStatus.PAUSED);

                    machineRepository.saveAndFlush(machine);

                    log.info(
                            "Machine recreation paused. Job: {}",
                            context.jobId());
                });
    }

    // =====================================================
    // JOB RESUMED
    // =====================================================

    @Override
    public void onResumed(
            JobLifecycleContext context) {

        findOwnedMachine(context)
                .ifPresent(machine -> {

                    machine.setRecreationStatus(
                            resolveRecreationStatus(
                                    context.currentStep()));

                    machine.setRecreationError(null);

                    machine.setRecreationCompletedAt(null);

                    machineRepository.saveAndFlush(machine);

                    log.info(
                            "Machine recreation resumed. "
                                    + "Job: {}, step: {}",
                            context.jobId(),
                            context.currentStep());
                });
    }

    // =====================================================
    // RECOVERY REQUIRED
    // =====================================================

    @Override
    public void onRecoveryRequired(
            JobLifecycleContext context) {

        findOwnedMachine(context)
                .ifPresent(machine -> {

                    machine.setRecreationStatus(
                            InstaboxRecreationStatus
                                    .RECOVERY_REQUIRED);

                    machine.setRecreationError(
                            createSafeError(
                                    context,
                                    "Machine recreation requires recovery"));

                    machine.setRecreationCompletedAt(null);

                    machineRepository.saveAndFlush(machine);

                    log.warn(
                            "Machine recreation requires recovery. "
                                    + "Job: {}, step: {}",
                            context.jobId(),
                            context.currentStep());
                });
    }

    // =====================================================
    // FIND MACHINE OWNED BY CURRENT JOB
    // =====================================================

    private Optional<InstaboxMachineEntity> findOwnedMachine(
            JobLifecycleContext context) {

        validateContext(context);

        synchronizationGuard.lockOrganization(
                context.accountId());

        Long internalMachineId =
                parseInternalMachineId(
                        context.resourceId());

        var result =
                machineRepository.findByIdForUpdate(
                        internalMachineId);

        if (result.isEmpty()) {

            return Optional.empty();
        }

        InstaboxMachineEntity machine =
                result.get();

        if (!Objects.equals(
                machine.getOrganizationId(),
                context.accountId())) {

            throw new JobEngineException(
                    "MACHINE_ORGANIZATION_MISMATCH",
                    "Lifecycle machine organization mismatch");
        }

        if (machine.getActiveJobId() == null) {

            // The job may have failed or been cancelled
            // before recreation initialization.

            return Optional.empty();
        }

        if (!Objects.equals(
                machine.getActiveJobId(),
                context.jobId())) {

            throw new JobEngineException(
                    "RECREATION_OWNERSHIP_MISMATCH",
                    "Machine belongs to another recreation job");
        }

        return Optional.of(machine);
    }

    // =====================================================
    // REQUIRE MACHINE OWNERSHIP
    // =====================================================

    private InstaboxMachineEntity requireOwnedMachine(
            JobLifecycleContext context) {

        return findOwnedMachine(context)
                .orElseThrow(() ->
                        new JobEngineException(
                                "RECREATION_OWNERSHIP_REQUIRED",
                                "Machine recreation ownership is unavailable"));
    }

    // =====================================================
    // VALIDATE COMPLETION
    // =====================================================

    private void validateCompletion(
            JobLifecycleContext context,
            InstaboxMachineEntity machine) {

        if (!context.getStateBoolean(
                InstaboxRecreationConstants.DATABASE_UPDATED,
                false)) {

            throw new JobEngineException(
                    "DATABASE_UPDATE_REQUIRED",
                    "Machine database update is incomplete");
        }

        if (!context.getStateBoolean(
                InstaboxRecreationConstants.MACHINE_VERIFIED,
                false)) {

            throw new JobEngineException(
                    "MACHINE_VERIFICATION_REQUIRED",
                    "Final machine verification is incomplete");
        }

        String oldMachineId =
                context.getStateString(
                        InstaboxRecreationConstants.OLD_MACHINE_ID);

        String newMachineId =
                context.getStateString(
                        InstaboxRecreationConstants.NEW_MACHINE_ID);

        if (oldMachineId == null
                || oldMachineId.isBlank()
                || newMachineId == null
                || newMachineId.isBlank()
                || Objects.equals(oldMachineId, newMachineId)) {

            throw new JobEngineException(
                    "INVALID_RECREATION_MACHINE_IDS",
                    "Original and replacement machine IDs are invalid");
        }

        if (!Objects.equals(
                machine.getMachineId(),
                newMachineId)) {

            throw new JobEngineException(
                    "REPLACEMENT_MACHINE_MISMATCH",
                    "Database machine ID does not match replacement");
        }

        if (!Objects.equals(
                machine.getPreviousMachineId(),
                oldMachineId)) {

            throw new JobEngineException(
                    "PREVIOUS_MACHINE_MISMATCH",
                    "Previous machine ID does not match backup");
        }

        if (!Objects.equals(
                machine.getReplacementMachineId(),
                newMachineId)) {

            throw new JobEngineException(
                    "REPLACEMENT_ID_NOT_REGISTERED",
                    "Replacement machine ID is not registered");
        }

        String verifiedMachineId =
                context.getStateString("verifiedMachineId");

        if (!Objects.equals(
                verifiedMachineId,
                newMachineId)) {

            throw new JobEngineException(
                    "VERIFIED_MACHINE_MISMATCH",
                    "Verified machine ID does not match replacement");
        }

        String expectedGeneration =
                context.getStateString(
                        InstaboxRecreationConstants.MACHINE_GENERATION);

        String verifiedGeneration =
                context.getStateString(
                        "verifiedGeneration");

        if (machine.getGeneration() == null
                || machine.getGeneration() < 2
                || !Objects.equals(
                        String.valueOf(machine.getGeneration()),
                        expectedGeneration)
                || !Objects.equals(
                        expectedGeneration,
                        verifiedGeneration)) {

            throw new JobEngineException(
                    "MACHINE_GENERATION_MISMATCH",
                    "Machine generation verification failed");
        }
    }

    // =====================================================
    // RESOLVE RECREATION STATUS FROM CURRENT STEP
    // =====================================================

    private InstaboxRecreationStatus resolveRecreationStatus(
            String stepName) {

        if (stepName == null || stepName.isBlank()) {

            return InstaboxRecreationStatus.QUEUED;
        }

        return switch (stepName) {

            case "VALIDATE_MACHINE" ->
                    InstaboxRecreationStatus.VALIDATING;

            case "BACKUP_CONFIGURATION" ->
                    InstaboxRecreationStatus.BACKING_UP;

            case "PREFLIGHT_VALIDATION" ->
                    InstaboxRecreationStatus.PREFLIGHT_CHECK;

            case "DELETE_OLD_MACHINE" ->
                    InstaboxRecreationStatus.DELETING;

            case "WAIT_FOR_DELETION" ->
                    InstaboxRecreationStatus.WAITING_FOR_DELETION;

            case "CREATE_NEW_MACHINE" ->
                    InstaboxRecreationStatus.CREATING;

            case "WAIT_FOR_MACHINE_READY" ->
                    InstaboxRecreationStatus.WAITING_FOR_READY;

            case "CONFIGURE_SSH" ->
                    InstaboxRecreationStatus.CONFIGURING_SSH;

            case "INSTALL_PACKAGES" ->
                    InstaboxRecreationStatus.INSTALLING_PACKAGES;

            case "RESTORE_PORTS" ->
                    InstaboxRecreationStatus.RESTORING_PORTS;

            case "UPDATE_DATABASE" ->
                    InstaboxRecreationStatus.UPDATING_DATABASE;

            case "VERIFY_MACHINE" ->
                    InstaboxRecreationStatus.VERIFYING;

            default ->
                    InstaboxRecreationStatus.RECOVERY_REQUIRED;
        };
    }

    // =====================================================
    // VALIDATE LIFECYCLE CONTEXT
    // =====================================================

    private void validateContext(
            JobLifecycleContext context) {

        if (!Objects.equals(
                context.jobType(),
                getJobType())
                || context.jobVersion() != getJobVersion()) {

            throw new JobEngineException(
                    "INVALID_LIFECYCLE_JOB_TYPE",
                    "Unexpected recreation lifecycle job type");
        }

        if (!Objects.equals(
                context.provider(),
                InstaboxRecreationConstants.PROVIDER)) {

            throw new JobEngineException(
                    "INVALID_LIFECYCLE_PROVIDER",
                    "Unexpected recreation lifecycle provider");
        }

        if (context.jobId() == null
                || context.jobId().isBlank()
                || context.accountId() == null
                || context.accountId().isBlank()) {

            throw new JobEngineException(
                    "INVALID_LIFECYCLE_CONTEXT",
                    "Job and organization IDs are required");
        }
    }

    // =====================================================
    // PARSE INTERNAL MACHINE ID
    // =====================================================

    private Long parseInternalMachineId(
            String resourceId) {

        try {

            Long id = Long.valueOf(resourceId);

            if (id <= 0) {

                throw new NumberFormatException(
                        "Machine ID must be positive");
            }

            return id;

        } catch (NumberFormatException exception) {

            throw new JobEngineException(
                    "INVALID_INTERNAL_MACHINE_ID",
                    "Invalid recreation machine resource ID");
        }
    }

    // =====================================================
    // CREATE SAFE ERROR MESSAGE
    // =====================================================

    private String createSafeError(
            JobLifecycleContext context,
            String message) {

        String errorCode =
                context.errorCode();

        if (errorCode == null
                || !errorCode.matches("[A-Z0-9_]{1,100}")) {

            return message;
        }

        return message + ": " + errorCode;
    }
}