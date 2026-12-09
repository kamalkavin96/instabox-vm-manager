package com.kamalkavin96.backend.instabox.services;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.docker.service.DockerInventoryCleanup;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineRenameRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.dto.response.sync.MachineSyncResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.mapper.InstaboxMachineMapper;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.JsonNode;

/**
 * Service responsible for managing Instabox machines.
 *
 * Responsibilities:
 * - Retrieve registered machines.
 * - Insert or update machine records.
 * - Synchronize machine ports.
 * - Delete machines and associated ports.
 * - Support organization-level synchronization and deletion.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxMachineService {

        private final InstaboxMachineRepository instaboxMachineRepository;
        private final InstaboxOrganizationRepository instaboxOrganizationRepository;
        private final InstaboxPortService instaboxPortService;
        private final InstaBoxSshConfigService instaBoxSshConfigService;
        private final InstaBoxSftpConfigService instaBoxSftpConfigService;
        private final DockerInventoryCleanup dockerInventoryCleanup;

        private final InstaboxMachinesApiClient instaboxMachinesApiClient;

        private static final String MACHINE_NOT_FOUND = "Machine not found: %s";
        private static final String ORG_NOT_FOUND = "Organization not found: %s";
        private static final String INVALID_MACHINE_IDENTITY = "Invalid remote machine identity";
        private static final String MACHINE_ORG_CONFLICT = "Machine belongs to another organization";

        // ###################################################
        // Retrieve Machines
        // ###################################################

        /**
         * Retrieves all registered machines from the local database.
         *
         * @return list of machine response DTOs
         */
        public List<InstaboxMachineResponse> getAllMachines() {

                return instaboxMachineRepository.findAll()
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        /**
         * Retrieves all machines belonging to an organization.
         *
         * @param organizationId Instabox organization ID
         * @return list of machines belonging to the organization
         */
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

        /**
         * Retrieves a machine using its Instabox machine ID.
         *
         * @param machineId Instabox machine ID
         * @return machine response DTO
         */
        public InstaboxMachineResponse getMachineByMachineId(
                        String machineId) {

                return toResponse(
                                findMachineById(machineId));
        }

        /**
         * Counts registered machines belonging to an organization.
         *
         * @param organizationId Instabox organization ID
         * @return total number of registered machines
         */
        public long countByOrganizationId(String organizationId) {

                return instaboxMachineRepository
                                .countByOrganizationId(organizationId);
        }

        // ###################################################
        // Insert or Update Machine
        // ###################################################

        /**
         * Inserts a new machine or updates an existing machine.
         *
         * The Instabox machine ID is used to identify an existing
         * record. Its database primary key is preserved when updating.
         *
         * @param instaboxMachineEntity machine entity
         * @return persisted machine entity
         */
        @Transactional
        public InstaboxMachineEntity upSertMachine(
                        InstaboxMachineEntity instaboxMachineEntity) {

                instaboxMachineRepository
                                .findByMachineId(instaboxMachineEntity.getMachineId())
                                .ifPresent(existing -> instaboxMachineEntity.setId(existing.getId()));

                instaboxMachineEntity.setSyncedAt(
                                OffsetDateTime.now());

                return instaboxMachineRepository.save(
                                instaboxMachineEntity);
        }

        // ###################################################
        // Delete Machines
        // ###################################################

        /**
         * Deletes a machine and all its associated local ports.
         *
         * Deletion order:
         * 1. Associated ports.
         * 2. Machine.
         *
         * This operation does not destroy the remote Instabox machine.
         *
         * @param machineId Instabox machine ID
         */
        @Transactional
        public void deleteMachineById(String machineId) {

                InstaboxMachineEntity machine = findMachineById(machineId);
                deleteMachineConnections(machineId);
                int deletedPorts = instaboxPortService.deleteByMachineIds(List.of(machineId));
                dockerInventoryCleanup.delete(machineId);
                instaboxMachineRepository.delete(machine);

                log.info(
                                "Machine deleted: {}, associated ports deleted: {}",
                                machineId,
                                deletedPorts);
        }

        /**
         * Deletes all machines belonging to an organization.
         *
         * Associated ports are deleted before the machine records.
         * This method is also used during organization deletion.
         *
         * @param organizationId Instabox organization ID
         */
        @Transactional
        public void deleteByOrganizationId(String organizationId) {

                List<String> machineIds = instaboxMachineRepository
                                .findByOrganizationId(organizationId)
                                .stream()
                                .map(InstaboxMachineEntity::getMachineId)
                                .toList();
                machineIds.forEach(this::deleteMachineConnections);
                int deletedPorts = instaboxPortService.deleteByMachineIds(machineIds);
                machineIds.forEach(dockerInventoryCleanup::delete);

                long deletedMachines = instaboxMachineRepository.deleteByOrganizationId(
                                organizationId);

                log.info(
                                "Organization: {}, machines deleted: {}, ports deleted: {}",
                                organizationId,
                                deletedMachines,
                                deletedPorts);
        }

        // ###################################################
        // Synchronize Machines
        // ###################################################

        /**
         * Synchronizes machine records received from Instabox.
         *
         * Used during initial organization registration.
         * This method synchronizes machine records only.
         *
         * @param machines remote Instabox machine list
         */
        @Transactional
        public void syncOrganizationMachines(List<Machine> machines) {

                InstaboxMachineMapper.toEntityList(machines)
                                .forEach(this::upSertMachine);
        }

        /**
         * Synchronizes all ports belonging to a selected machine.
         *
         * Synchronization operations:
         * - Insert new remote ports.
         * - Update existing local ports.
         * - Delete local ports that no longer exist remotely.
         *
         * Returns the complete machine list using the existing
         * InstaboxMachineResponse DTO.
         *
         * @param machineId Instabox machine ID
         * @return complete updated machine list
         */
        @Transactional
        public List<InstaboxMachineResponse> syncAllByMachineId(
                        String machineId) {

                InstaboxMachineEntity machine = findMachineById(machineId);

                InstaboxOrganizationEntity organization = findOrginizationById(
                                machine.getOrganizationId());

                log.info(
                                "Starting machine port synchronization: {}",
                                machineId);

                instaboxPortService.syncPorts(
                                machineId,
                                organization.getApiKey());

                log.info(
                                "Machine port synchronization completed: {}",
                                machineId);

                return getAllMachines();
        }

        /**
         * Synchronizes a remote machine and all its associated ports.
         *
         * Used during organization-level synchronization.
         *
         * @param machine        remote machine details
         * @param organizationId owning organization ID
         * @param apiKey         organization API key
         * @return internal port synchronization summary
         */
        @Transactional
        public MachineSyncResponse syncMachine(
                        Machine machine,
                        String organizationId,
                        String apiKey) {

                if (machine == null
                                || machine.machineId() == null
                                || machine.machineId().isBlank()
                                || (machine.orgId() != null
                                                && !organizationId.equals(machine.orgId()))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        INVALID_MACHINE_IDENTITY);
                }

                InstaboxMachineEntity entity = InstaboxMachineMapper.toEntity(machine);

                entity.setOrganizationId(organizationId);

                // Prevent updating a machine owned by another organization.
                instaboxMachineRepository
                                .findByMachineId(entity.getMachineId())
                                .ifPresent(existing -> {

                                        if (!organizationId.equals(
                                                        existing.getOrganizationId())) {

                                                throw new ResponseStatusException(
                                                                HttpStatus.CONFLICT,
                                                                MACHINE_ORG_CONFLICT);
                                        }
                                });

                // Insert or update the machine.
                upSertMachine(entity);

                // Synchronize all associated ports.
                MachineSyncResponse response = instaboxPortService.syncPorts(
                                entity.getMachineId(),
                                apiKey);
                createMachineConnections(entity.getMachineId());
                return response;
        }

        // ###################################################
        // Helper Methods
        // ###################################################

        /**
         * Finds a machine or throws HTTP 404.
         *
         * @param machineId Instabox machine ID
         * @return machine entity
         */
        private InstaboxMachineEntity findMachineById(
                        String machineId) {

                return instaboxMachineRepository
                                .findByMachineId(machineId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                MACHINE_NOT_FOUND.formatted(machineId)));
        }

        /**
         * Finds an organization or throws HTTP 404.
         *
         * @param organizationId Instabox organization ID
         * @return organization entity
         */
        public InstaboxOrganizationEntity findOrginizationById(
                        String organizationId) {

                return instaboxOrganizationRepository
                                .findByOrganizationId(organizationId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                ORG_NOT_FOUND.formatted(organizationId)));
        }

        /**
         * Converts a machine entity into the existing response DTO.
         *
         * @param m machine entity
         * @return machine response DTO
         */
        public InstaboxMachineResponse toResponse(
                        InstaboxMachineEntity m) {

                return InstaboxMachineResponse.builder()
                                .id(m.getId())
                                .machineId(m.getMachineId())
                                .name(m.getName())
                                .desiredState(m.getDesiredState())
                                .state(m.getState())
                                .revision(m.getRevision())
                                .operationId(m.getOperationId())
                                .templateId(m.getTemplateId())
                                .templateVersion(m.getTemplateVersion())
                                .templateDigest(m.getTemplateDigest())
                                .vcpus(m.getVcpus())
                                .memMiB(m.getMemMiB())
                                .persistentDiskGiB(m.getPersistentDiskGiB())
                                .rootDiskGiB(m.getRootDiskGiB())
                                .storageSizeGiB(m.getStorageSizeGiB())
                                .storageMountPath(m.getStorageMountPath())
                                .storagePersistent(m.getStoragePersistent())
                                .storageSynced(m.getStorageSynced())
                                .snapshotSeq(m.getSnapshotSeq())
                                .runtimeReady(m.getRuntimeReady())
                                .processesPreserved(m.getProcessesPreserved())
                                .autoSuspendAfterSeconds(m.getAutoSuspendAfterSeconds())
                                .maxRunMinutes(m.getMaxRunMinutes())
                                .runStartedAt(m.getRunStartedAt())
                                .readyAt(m.getReadyAt())
                                .cooldownUntil(m.getCooldownUntil())
                                .metadata(m.getMetadata())
                                .vault(m.getVault())
                                .guestUser(m.getGuestUser())
                                .organizationId(m.getOrganizationId())
                                .free(m.getFree())
                                .oomKills(m.getOomKills())
                                .machineCreatedAt(m.getMachineCreatedAt())
                                .machineUpdatedAt(m.getMachineUpdatedAt())
                                .syncedAt(m.getSyncedAt())
                                .build();
        }

        public void createMachineConnections(String machineId) {
                instaBoxSshConfigService.createManagedSshConfig(machineId);
                instaBoxSftpConfigService.createManagedSftpConfig(machineId);
        }

        public void deleteMachineConnections(String machineId) {
                instaBoxSshConfigService.deleteManagedSshConfig(machineId);
                instaBoxSftpConfigService.deleteManagedSftpConfig(machineId);
        }

        @Transactional
        public void provisionOrganizationMachines(String organizationId) {

                InstaboxOrganizationEntity organization = findOrginizationById(organizationId);
                List<InstaboxMachineEntity> machines = instaboxMachineRepository.findByOrganizationId(organizationId);
                for (InstaboxMachineEntity machine : machines) {
                        String machineId = machine.getMachineId();
                        instaboxPortService.syncPorts(machineId, organization.getApiKey());
                        createMachineConnections(machineId);
                }
        }

        // ###################################################
        // Rename Machine
        // ###################################################

        @Transactional
        public JsonNode renameMachine(
                        String machineId,
                        InstaboxMachineRenameRequest request) {

                if (request == null || !StringUtils.hasText(request.name())) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Machine name is required");
                }

                String machineName = request.name().trim();

                InstaboxMachineEntity machine = findMachineById(machineId);

                InstaboxOrganizationEntity organization = findOrginizationById(machine.getOrganizationId());

                // Rename machine in Instabox
                JsonNode response = instaboxMachinesApiClient.renameMachine(
                                machineId,
                                machineName,
                                organization.getApiKey());

                // Retrieve updated machine information
                JsonNode updatedMachine = instaboxMachinesApiClient.getMachine(
                                machineId,
                                organization.getApiKey());

                if (updatedMachine == null
                                || !machineName.equals(updatedMachine.path("name").asString())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Machine rename could not be confirmed");
                }

                // Update local database
                machine.setName(machineName);

                instaboxMachineRepository.save(machine);

                log.info(
                                "Machine renamed successfully. Machine ID: {}, Name: {}",
                                machineId,
                                machineName);

                return response;
        }
}