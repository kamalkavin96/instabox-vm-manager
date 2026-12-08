package com.kamalkavin96.backend.instabox.services;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;
import com.kamalkavin96.backend.instabox.mapper.InstaboxMachineMapper;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class InstaboxMachineService {

    private final InstaboxMachineRepository instaboxMachineRepository;

    private final InstaboxOrganizationRepository instaboxOrganizationRepository;

    private final InstaboxPortService instaboxPortService;

    private final InstaboxSynchronizationGuard synchronizationGuard;

    // =====================================================
    // GET MACHINES BY ORGANIZATION ID
    // =====================================================

    @Transactional(readOnly = true)
    public List<InstaboxMachineResponse> getMachineByOrginizationId(
            String organizationId) {

        InstaboxOrganizationEntity organization = findOrginizationById(organizationId);

        return instaboxMachineRepository
                .findByOrganizationId(
                        organization.getOrganizationId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // =====================================================
    // GET MACHINE BY PROVIDER MACHINE ID
    // =====================================================

    @Transactional(readOnly = true)
    public InstaboxMachineResponse getMachineByMachineId(
            String machineId) {

        InstaboxMachineEntity machine = findMachineById(machineId);

        return toResponse(machine);
    }

    // =====================================================
    // GET ALL MACHINES
    // =====================================================

    @Transactional(readOnly = true)
    public List<InstaboxMachineResponse> getAllMachines() {

        return instaboxMachineRepository
                .findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // =====================================================
    // DELETE MACHINE
    // =====================================================

    @Transactional
    public void deleteMachineById(String machineId) {

        InstaboxMachineEntity existing = findMachineById(machineId);

        // Acquire organization and machine locks.
        // Reject deletion during active recreation.

        InstaboxMachineEntity machine = synchronizationGuard.lockMutableMachine(
                existing.getOrganizationId(),
                machineId);

        log.info(
                "Deleting local machine record: {}",
                machine.getMachineId());

        // Delete associated port records.

        instaboxPortService.deleteByMachineId(
                machine.getMachineId());

        // Delete machine record.

        instaboxMachineRepository.delete(machine);

        log.info(
                "Local machine record deleted: {}",
                machineId);
    }

    // =====================================================
    // DELETE ALL MACHINES BY ORGANIZATION ID
    // =====================================================

    @Transactional
    public void deleteByOrganizationId(
            String organizationId) {

        validateOrganizationId(organizationId);

        // Prevent organization machine deletion
        // while recreation is active.

        synchronizationGuard.assertOrganizationMutable(
                organizationId);

        List<InstaboxMachineEntity> machines = instaboxMachineRepository
                .findByOrganizationId(organizationId);

        // Remove associated port records.

        for (InstaboxMachineEntity machine : machines) {

            instaboxPortService.deleteByMachineId(
                    machine.getMachineId());
        }

        long deletedCount = instaboxMachineRepository
                .deleteByOrganizationId(organizationId);

        log.info(
                "Deleted {} local machines for organization: {}",
                deletedCount,
                organizationId);
    }

    // =====================================================
    // UPSERT MACHINE
    // =====================================================

    @Transactional
    public InstaboxMachineEntity upSertMachine(
            InstaboxMachineEntity incoming) {

        validateIncomingMachine(incoming);

        String organizationId = incoming.getOrganizationId();

        // Acquire organization lock and ensure
        // no active machine recreation exists.

        synchronizationGuard.assertOrganizationMutable(
                organizationId);

        return upsertMachineUnderLock(incoming);
    }

    // =====================================================
    // SYNCHRONIZE ORGANIZATION MACHINES
    // =====================================================

    @Transactional
    public void syncOrganizationMachines(
            List<Machine> machines,
            String apiKey) {

        if (machines == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Provider machine response is unavailable");
        }

        if (machines.isEmpty()) {

            log.debug(
                    "No provider machines available for synchronization");

            return;
        }

        // =================================================
        // VALIDATE ORGANIZATION
        // =================================================

        Machine firstMachine = machines.getFirst();

        if (firstMachine == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Provider returned an invalid machine");
        }

        String organizationId = firstMachine.orgId();

        if (organizationId == null
                || organizationId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Provider organization ID is unavailable");
        }

        if (apiKey == null || apiKey.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Organization API key is required");
        }

        // =================================================
        // ACQUIRE ORGANIZATION LOCK
        // =================================================

        if (synchronizationGuard.hasActiveRecreation(
                organizationId)) {

            log.info(
                    "Skipping synchronization for organization {} "
                            + "because machine recreation is active",
                    organizationId);

            return;
        }

        // =================================================
        // VALIDATE PROVIDER MACHINE LIST
        // =================================================

        for (Machine remoteMachine : machines) {

            if (remoteMachine == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Provider returned an invalid machine");
            }

            if (!Objects.equals(
                    organizationId,
                    remoteMachine.orgId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Mixed organization machine response");
            }

            if (remoteMachine.machineId() == null
                    || remoteMachine.machineId().isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Provider machine ID is unavailable");
            }
        }

        log.info(
                "Synchronizing {} machines for organization: {}",
                machines.size(),
                organizationId);

        int synchronizedCount = 0;

        int skippedCount = 0;

        // =================================================
        // SYNCHRONIZE MACHINES
        // =================================================

        for (Machine remoteMachine : machines) {

            String machineId = remoteMachine.machineId();

            // =============================================
            // IGNORE RETIRED MACHINE
            // =============================================

            if (synchronizationGuard.isRetiredMachine(
                    organizationId,
                    machineId)) {

                log.debug(
                        "Skipping retired machine: {}",
                        machineId);

                skippedCount++;

                continue;
            }

            // =============================================
            // MAP PROVIDER RESPONSE
            // =============================================

            InstaboxMachineEntity incoming = InstaboxMachineMapper.toEntity(
                    remoteMachine);

            // =============================================
            // UPSERT MACHINE
            // =============================================

            InstaboxMachineEntity saved = upsertMachineUnderLock(incoming);

            // =============================================
            // SYNCHRONIZE MACHINE PORTS
            // =============================================

            instaboxPortService.syncMachinePorts(
                    saved.getMachineId(),
                    apiKey);

            synchronizedCount++;
        }

        log.info(
                "Organization synchronization completed. "
                        + "Organization: {}, synchronized: {}, skipped: {}",
                organizationId,
                synchronizedCount,
                skippedCount);
    }

    // =====================================================
    // SYNCHRONIZE INDIVIDUAL MACHINE PORTS
    // =====================================================

    @Transactional
    public void syncAllByMachines(String machineId) {

        InstaboxMachineEntity existing = findMachineById(machineId);

        String organizationId = existing.getOrganizationId();

        // =================================================
        // ACQUIRE ORGANIZATION AND MACHINE LOCKS
        // =================================================

        InstaboxMachineEntity machine = synchronizationGuard.lockMutableMachine(
                organizationId,
                machineId);

        // =================================================
        // RETRIEVE ORGANIZATION
        // =================================================

        InstaboxOrganizationEntity organization = findOrginizationById(
                machine.getOrganizationId());

        String apiKey = organization.getApiKey();

        if (apiKey == null || apiKey.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Organization API key is unavailable");
        }

        // =================================================
        // SYNCHRONIZE MACHINE PORTS
        // =================================================

        log.info(
                "Synchronizing ports for machine: {}",
                machineId);

        instaboxPortService.syncMachinePorts(
                machine.getMachineId(),
                apiKey);

        log.info(
                "Machine port synchronization completed: {}",
                machineId);
    }

    // =====================================================
    // INTERNAL UPSERT WITH ORGANIZATION LOCK
    // =====================================================

    private InstaboxMachineEntity upsertMachineUnderLock(
            InstaboxMachineEntity incoming) {

        validateIncomingMachine(incoming);

        String machineId = incoming.getMachineId();

        String organizationId = incoming.getOrganizationId();

        // =================================================
        // CHECK RETIRED MACHINE
        // =================================================

        if (synchronizationGuard.isRetiredMachine(
                organizationId,
                machineId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Retired machine cannot be synchronized");
        }

        // =================================================
        // LOCK EXISTING MACHINE
        // =================================================

        var existing = instaboxMachineRepository
                .findByMachineIdForUpdate(machineId);

        // =================================================
        // UPDATE EXISTING MACHINE
        // =================================================

        if (existing.isPresent()) {

            return updateExistingMachine(
                    existing.get(),
                    incoming);
        }

        // =================================================
        // INSERT NEW MACHINE
        // =================================================

        return insertNewMachine(incoming);
    }

    // =====================================================
    // UPDATE EXISTING MACHINE
    // =====================================================

    private InstaboxMachineEntity updateExistingMachine(
            InstaboxMachineEntity target,
            InstaboxMachineEntity incoming) {

        // =================================================
        // VALIDATE ORGANIZATION OWNERSHIP
        // =================================================

        if (!Objects.equals(
                target.getOrganizationId(),
                incoming.getOrganizationId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Machine organization mismatch");
        }

        // =================================================
        // PROTECT ACTIVE RECREATION
        // =================================================

        if (target.getActiveJobId() != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Machine recreation is active");
        }

        // =================================================
        // IGNORE STALE PROVIDER REVISION
        // =================================================

        if (isStaleProviderRevision(
                target,
                incoming)) {

            log.debug(
                    "Ignoring stale machine revision. "
                            + "Machine: {}, current revision: {}, "
                            + "incoming revision: {}",
                    target.getMachineId(),
                    target.getRevision(),
                    incoming.getRevision());

            return target;
        }

        // =================================================
        // UPDATE PROVIDER-OWNED FIELDS ONLY
        // =================================================

        InstaboxMachineMapper.updateProviderFields(
                target,
                incoming);

        target.setSyncedAt(
                OffsetDateTime.now());

        // =================================================
        // SAVE EXISTING MACHINE
        // =================================================

        InstaboxMachineEntity saved = instaboxMachineRepository.save(target);

        log.debug(
                "Existing machine updated. Internal ID: {}, "
                        + "machine ID: {}, generation: {}",
                saved.getId(),
                saved.getMachineId(),
                saved.getGeneration());

        return saved;
    }

    // =====================================================
    // INSERT NEW MACHINE
    // =====================================================

    private InstaboxMachineEntity insertNewMachine(
            InstaboxMachineEntity incoming) {

        // =================================================
        // INITIALIZE DATABASE IDENTITY
        // =================================================

        incoming.setId(null);

        incoming.setEntityVersion(null);

        // =================================================
        // INITIALIZE RECREATION TRACKING
        // =================================================

        incoming.setGeneration(1L);

        incoming.setRecreationStatus(
                InstaboxRecreationStatus.IDLE);

        incoming.setActiveJobId(null);

        incoming.setPreviousMachineId(null);

        incoming.setReplacementMachineId(null);

        incoming.setRecreationStartedAt(null);

        incoming.setRecreationCompletedAt(null);

        incoming.setRecreationError(null);

        // =================================================
        // INITIALIZE SYNCHRONIZATION TIMESTAMP
        // =================================================

        incoming.setSyncedAt(
                OffsetDateTime.now());

        // =================================================
        // SAVE NEW MACHINE
        // =================================================

        InstaboxMachineEntity saved = instaboxMachineRepository.save(incoming);

        log.info(
                "New machine discovered. Internal ID: {}, "
                        + "machine ID: {}, organization: {}",
                saved.getId(),
                saved.getMachineId(),
                saved.getOrganizationId());

        return saved;
    }

    // =====================================================
    // CHECK STALE PROVIDER REVISION
    // =====================================================

    private boolean isStaleProviderRevision(
            InstaboxMachineEntity existing,
            InstaboxMachineEntity incoming) {

        Long existingRevision = existing.getRevision();

        Long incomingRevision = incoming.getRevision();

        // No existing revision to compare.

        if (existingRevision == null) {

            return false;
        }

        // Do not overwrite a known revision
        // with an unknown revision.

        if (incomingRevision == null) {

            return true;
        }

        return incomingRevision < existingRevision;
    }

    // =====================================================
    // FIND MACHINE ENTITY
    // =====================================================

    private InstaboxMachineEntity findMachineById(
            String machineId) {

        if (machineId == null || machineId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Machine ID is required");
        }

        return instaboxMachineRepository
                .findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Machine not found: " + machineId));
    }

    // =====================================================
    // FIND ORGANIZATION ENTITY
    // =====================================================

    @Transactional(readOnly = true)
    public InstaboxOrganizationEntity findOrginizationById(
            String organizationId) {

        validateOrganizationId(organizationId);

        return instaboxOrganizationRepository
                .findByOrganizationId(organizationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Organization not found: "
                                + organizationId));
    }

    // =====================================================
    // FIND ALL MACHINES BY ORGANIZATION
    // =====================================================

    @Transactional(readOnly = true)
    public List<InstaboxMachineEntity> findAllOrginizationById(
            String organizationId) {

        validateOrganizationId(organizationId);

        return instaboxMachineRepository
                .findByOrganizationId(organizationId);
    }

    // =====================================================
    // VALIDATE ORGANIZATION ID
    // =====================================================

    private void validateOrganizationId(
            String organizationId) {

        if (organizationId == null
                || organizationId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Organization ID is required");
        }
    }

    // =====================================================
    // VALIDATE INCOMING MACHINE
    // =====================================================

    private void validateIncomingMachine(
            InstaboxMachineEntity incoming) {

        if (incoming == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Machine configuration is required");
        }

        if (incoming.getMachineId() == null
                || incoming.getMachineId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Machine ID is required");
        }

        validateOrganizationId(
                incoming.getOrganizationId());
    }

    // =====================================================
    // MAP ENTITY TO RESPONSE DTO
    // =====================================================

    public InstaboxMachineResponse toResponse(
            InstaboxMachineEntity m) {

        return InstaboxMachineResponse.builder()

                // =========================================
                // MACHINE IDENTITY
                // =========================================

                .id(m.getId())
                .machineId(m.getMachineId())
                .name(m.getName())
                .organizationId(m.getOrganizationId())

                // =========================================
                // MACHINE STATE
                // =========================================

                .desiredState(m.getDesiredState())
                .state(m.getState())
                .revision(m.getRevision())
                .operationId(m.getOperationId())

                // =========================================
                // TEMPLATE CONFIGURATION
                // =========================================

                .templateId(m.getTemplateId())
                .templateVersion(m.getTemplateVersion())
                .templateDigest(m.getTemplateDigest())

                // =========================================
                // COMPUTE CONFIGURATION
                // =========================================

                .vcpus(m.getVcpus())
                .memMiB(m.getMemMiB())

                // =========================================
                // DISK CONFIGURATION
                // =========================================

                .persistentDiskGiB(
                        m.getPersistentDiskGiB())

                .rootDiskGiB(
                        m.getRootDiskGiB())

                // =========================================
                // STORAGE CONFIGURATION
                // =========================================

                .storageSizeGiB(
                        m.getStorageSizeGiB())

                .storageMountPath(
                        m.getStorageMountPath())

                .storagePersistent(
                        m.getStoragePersistent())

                .storageSynced(
                        m.getStorageSynced())

                .snapshotSeq(
                        m.getSnapshotSeq())

                // =========================================
                // RUNTIME CONFIGURATION
                // =========================================

                .runtimeReady(
                        m.getRuntimeReady())

                .processesPreserved(
                        m.getProcessesPreserved())

                // =========================================
                // LIFECYCLE CONFIGURATION
                // =========================================

                .autoSuspendAfterSeconds(
                        m.getAutoSuspendAfterSeconds())

                .maxRunMinutes(
                        m.getMaxRunMinutes())

                .runStartedAt(
                        m.getRunStartedAt())

                .readyAt(
                        m.getReadyAt())

                .cooldownUntil(
                        m.getCooldownUntil())

                // =========================================
                // ADDITIONAL CONFIGURATION
                // =========================================

                .metadata(m.getMetadata())
                .vault(m.getVault())
                .guestUser(m.getGuestUser())
                .free(m.getFree())
                .oomKills(m.getOomKills())

                // =========================================
                // TIMESTAMPS
                // =========================================

                .machineCreatedAt(
                        m.getMachineCreatedAt())

                .machineUpdatedAt(
                        m.getMachineUpdatedAt())

                .syncedAt(
                        m.getSyncedAt())

                .build();
    }
}