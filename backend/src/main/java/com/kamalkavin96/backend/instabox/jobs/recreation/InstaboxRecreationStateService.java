package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import com.kamalkavin96.backend.jobengine.core.JobContext;
import com.kamalkavin96.backend.jobengine.entity.JobEntity;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;
import com.kamalkavin96.backend.jobengine.repository.JobRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxRecreationStateService {

        private final InstaboxMachineRepository machineRepository;

        private final InstaboxOrganizationRepository organizationRepository;

        private final JobRepository jobRepository;

        // =====================================================
        // INITIALIZE RECREATION
        // =====================================================

        @Transactional
        public InstaboxMachineEntity initialize(JobContext context) {

                validateExecutionOwnership(context);

                InstaboxMachineEntity machine = findMachineForUpdate(context);

                validateOrganization(context, machine);

                String activeJobId = machine.getActiveJobId();

                if (activeJobId != null
                                && !activeJobId.equals(context.jobId())) {

                        throw new JobEngineException(
                                        "MACHINE_RECREATION_IN_PROGRESS",
                                        "Machine is owned by another recreation job");
                }

                // Idempotent initialization.

                if (context.jobId().equals(activeJobId)) {
                        return machine;
                }

                machine.setActiveJobId(context.jobId());

                machine.setPreviousMachineId(
                                machine.getMachineId());

                machine.setReplacementMachineId(null);

                machine.setRecreationStatus(
                                InstaboxRecreationStatus.VALIDATING);

                machine.setRecreationStartedAt(
                                OffsetDateTime.now());

                machine.setRecreationCompletedAt(null);

                machine.setRecreationError(null);

                if (machine.getGeneration() == null) {
                        machine.setGeneration(1L);
                }

                return machineRepository.saveAndFlush(machine);
        }

        // =====================================================
        // GET OWNED MACHINE
        // =====================================================

        @Transactional(readOnly = true)
        public InstaboxMachineEntity getMachine(
                        JobContext context) {

                Long internalMachineId = getInternalMachineId(context);

                InstaboxMachineEntity machine = machineRepository.findById(internalMachineId)

                                .orElseThrow(() -> new JobEngineException(
                                                "INSTABOX_MACHINE_NOT_FOUND",
                                                "Machine not found: "
                                                                + internalMachineId));

                validateOrganization(context, machine);

                validateMachineOwnership(context, machine);

                return machine;
        }

        // =====================================================
        // UPDATE RECREATION STATUS
        // =====================================================

        @Transactional
        public void updateStatus(
                        JobContext context,
                        InstaboxRecreationStatus status) {

                validateExecutionOwnership(context);

                InstaboxMachineEntity machine = findMachineForUpdate(context);

                validateOrganization(context, machine);

                validateMachineOwnership(context, machine);

                machine.setRecreationStatus(status);
        }

        // =====================================================
        // GET ORGANIZATION API KEY
        // =====================================================

        @Transactional(readOnly = true)
        public String getApiKey(JobContext context) {

                String organizationId = context.accountId();

                if (organizationId == null
                                || organizationId.isBlank()) {

                        throw new JobEngineException(
                                        "INSTABOX_ORGANIZATION_REQUIRED",
                                        "Organization ID is required");
                }

                var organization = organizationRepository
                                .findByOrganizationId(organizationId)

                                .orElseThrow(() -> new JobEngineException(
                                                "INSTABOX_ORGANIZATION_NOT_FOUND",
                                                "Organization is unavailable"));

                String apiKey = organization.getApiKey();

                if (apiKey == null || apiKey.isBlank()) {

                        throw new JobEngineException(
                                        "INSTABOX_API_KEY_MISSING",
                                        "Organization API key is unavailable");
                }

                return apiKey;
        }

        // =====================================================
        // VERIFY CURRENT JOB EXECUTION OWNERSHIP
        // =====================================================

        private void validateExecutionOwnership(
                        JobContext context) {

                JobEntity job = jobRepository
                                .findByJobIdForUpdate(context.jobId())

                                .orElseThrow(() -> new JobEngineException(
                                                "JOB_NOT_FOUND",
                                                "Recreation job is unavailable"));

                Instant now = Instant.now();

                boolean valid = job.getStatus() == JobStatus.RUNNING

                                && Objects.equals(
                                                job.getProcessorId(),
                                                context.processorId())

                                && Objects.equals(
                                                job.getFencingToken(),
                                                context.fencingToken())

                                && Objects.equals(
                                                job.getCurrentStep(),
                                                context.stepName())

                                && job.getLeaseUntil() != null

                                && job.getLeaseUntil().isAfter(now)

                                && !context.isDeadlineExceeded();

                if (!valid) {

                        throw new JobEngineException(
                                        "EXECUTION_OWNERSHIP_LOST",
                                        "Recreation execution ownership is no longer valid");
                }
        }

        // =====================================================
        // FIND MACHINE WITH DATABASE LOCK
        // =====================================================

        private InstaboxMachineEntity findMachineForUpdate(
                        JobContext context) {

                Long internalMachineId = getInternalMachineId(context);

                return machineRepository
                                .findByIdForUpdate(internalMachineId)

                                .orElseThrow(() -> new JobEngineException(
                                                "INSTABOX_MACHINE_NOT_FOUND",
                                                "Machine not found: "
                                                                + internalMachineId));
        }

        // =====================================================
        // VALIDATE ORGANIZATION
        // =====================================================

        private void validateOrganization(
                        JobContext context,
                        InstaboxMachineEntity machine) {

                if (!Objects.equals(
                                context.accountId(),
                                machine.getOrganizationId())) {

                        throw new JobEngineException(
                                        "INSTABOX_ORGANIZATION_MISMATCH",
                                        "Machine does not belong to the job organization");
                }
        }

        // =====================================================
        // VALIDATE MACHINE OWNERSHIP
        // =====================================================

        private void validateMachineOwnership(
                        JobContext context,
                        InstaboxMachineEntity machine) {

                if (!Objects.equals(
                                context.jobId(),
                                machine.getActiveJobId())) {

                        throw new JobEngineException(
                                        "MACHINE_RECREATION_OWNERSHIP_LOST",
                                        "Job does not own this machine recreation");
                }
        }

        // =====================================================
        // INTERNAL MACHINE ID
        // =====================================================

        private Long getInternalMachineId(
                        JobContext context) {

                try {

                        Long id = Long.valueOf(
                                        context.resourceId());

                        if (id <= 0) {

                                throw new NumberFormatException(
                                                "Machine ID must be positive");
                        }

                        return id;

                } catch (NumberFormatException exception) {

                        throw new JobEngineException(
                                        "INVALID_INTERNAL_MACHINE_ID",
                                        "Invalid internal machine ID");
                }
        }

        @Transactional
        public void assertExecutionOwnership(JobContext context) {

                validateExecutionOwnership(context);

                InstaboxMachineEntity machine = findMachineForUpdate(context);

                validateOrganization(context, machine);

                validateMachineOwnership(context, machine);
        }

        @Transactional
        public void recordReplacementMachine(
                        JobContext context,
                        String replacementMachineId) {

                validateExecutionOwnership(context);

                if (replacementMachineId == null
                                || replacementMachineId.isBlank()) {

                        throw new JobEngineException(
                                        "INVALID_REPLACEMENT_MACHINE_ID",
                                        "Replacement machine ID is required");
                }

                InstaboxMachineEntity machine = findMachineForUpdate(context);

                validateOrganization(context, machine);

                validateMachineOwnership(context, machine);

                if (Objects.equals(
                                machine.getPreviousMachineId(),
                                replacementMachineId)) {

                        throw new JobEngineException(
                                        "INVALID_REPLACEMENT_MACHINE_ID",
                                        "Replacement machine cannot be the old machine");
                }

                String existingReplacement = machine.getReplacementMachineId();

                if (existingReplacement != null
                                && !existingReplacement.equals(
                                                replacementMachineId)) {

                        throw new JobEngineException(
                                        "REPLACEMENT_MACHINE_CONFLICT",
                                        "A different replacement machine is already recorded");
                }

                machine.setReplacementMachineId(
                                replacementMachineId);

                machine.setRecreationStatus(
                                InstaboxRecreationStatus.WAITING_FOR_READY);

                machineRepository.saveAndFlush(machine);
        }

        @Transactional(readOnly = true)
        public String getReplacementMachineId(
                        JobContext context) {

                return getMachine(context)
                                .getReplacementMachineId();
        }
}