package com.kamalkavin96.backend.instabox.services;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;
import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.response.port.InstaboxPortsResponseDto;
import com.kamalkavin96.backend.instabox.dto.response.sync.MachineSyncResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxPortsRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Service responsible for managing Instabox machine ports.
 *
 * Responsibilities:
 * - Retrieve registered machine ports.
 * - Rename remote machine ports and update local records.
 * - Delete individual or multiple local ports.
 * - Synchronize remote ports with the local database.
 * - Remove local ports that no longer exist in Instabox.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxPortService {

    private final InstaboxPortsRepository instaboxPortsRepository;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaboxPortsApiClient instaboxPortsApiClient;
    private final ObjectMapper objectMapper;

    private static final String MACHINE_NOT_FOUND =
            "Machine not found: %s";

    private static final String ORG_NOT_FOUND =
            "Organization not found: %s";

    private static final String PORT_NOT_FOUND =
            "Port not found: %s";

    private static final String INVALID_PORT_LIST =
            "Invalid remote port list";

    private static final String INVALID_PORT_IDENTITY =
            "Invalid remote port identity";

    // ###################################################
    // Retrieve Ports
    // ###################################################

    /**
     * Retrieves all registered machine ports.
     *
     * @return list of existing port response DTOs
     */
    public List<InstaboxPortsResponseDto> getAllmachinePorts() {

        return instaboxPortsRepository.findAllMachinesPorts();
    }

    /**
     * Retrieves all locally registered ports of a machine.
     *
     * @param machineId Instabox machine ID
     * @return list of machine port entities
     */
    public List<InstaboxPortsEntity> getAllPortByMachineId(
            String machineId) {

        return instaboxPortsRepository
                .findAllByMachineId(machineId);
    }

    // ###################################################
    // Update Port
    // ###################################################

    /**
     * Renames a machine port using the Instabox API and updates
     * the corresponding local database record.
     *
     * @param machineId Instabox machine ID
     * @param addMachinePortRequest port update request
     * @return updated port entity
     */
    public InstaboxPortsEntity renameMachinePort(
            String machineId,
            AddMachinePortRequest addMachinePortRequest) {

        InstaboxMachineEntity instaboxMachine =
                instaboxMachineRepository
                        .findByMachineId(machineId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                MACHINE_NOT_FOUND.formatted(machineId)
                        ));

        InstaboxOrganizationEntity instaboxOrganization =
                instaboxOrganizationRepository
                        .findByOrganizationId(
                                instaboxMachine.getOrganizationId()
                        )
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                ORG_NOT_FOUND.formatted(
                                        instaboxMachine.getOrganizationId()
                                )
                        ));

        String apiKey = instaboxOrganization.getApiKey();

        JsonNode data =
                instaboxPortsApiClient.addMachinePort(
                        machineId,
                        apiKey,
                        addMachinePortRequest
                );

        return updatePortDetails(data);
    }

    // ###################################################
    // Delete Ports
    // ###################################################

    /**
     * Deletes all local ports belonging to the specified machines.
     *
     * Used during machine and organization cascading deletion.
     *
     * @param machineIds list of Instabox machine IDs
     * @return number of affected port records
     */
    @Transactional
    public int deleteByMachineIds(List<String> machineIds) {

        if (machineIds == null || machineIds.isEmpty()) {
            return 0;
        }

        int deleted =
                instaboxPortsRepository.deleteAllByMachineIds(
                        machineIds
                );

        log.info(
                "Deleted {} port records for {} machines",
                deleted,
                machineIds.size()
        );

        return deleted;
    }

    /**
     * Deletes a specific local port belonging to a machine.
     *
     * Both machine ID and port ID are used because the ports
     * table has a composite unique constraint.
     *
     * This operation does not delete the remote Instabox port.
     *
     * @param machineId Instabox machine ID
     * @param portId Instabox port ID
     */
    @Transactional
    public void deletePort(
            String machineId,
            String portId) {

        int deleted =
                instaboxPortsRepository.deleteMachinePort(
                        machineId,
                        portId
                );

        if (deleted == 0) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    PORT_NOT_FOUND.formatted(portId)
            );
        }

        log.info(
                "Port deleted: {}, machine: {}",
                portId,
                machineId
        );
    }

    // ###################################################
    // Synchronize Ports
    // ###################################################

    /**
     * Synchronizes all remote ports of a machine with the
     * local database.
     *
     * Instabox is treated as the source of truth.
     *
     * Synchronization rules:
     * - Remote port not present locally: INSERT.
     * - Remote port already present locally: UPDATE.
     * - Local port not present remotely: DELETE.
     *
     * A null or invalid remote response is rejected to prevent
     * accidental deletion of local port records.
     *
     * A valid empty remote port list removes all local ports
     * belonging to the selected machine.
     *
     * @param machineId Instabox machine ID
     * @param apiKey owning organization API key
     * @return internal synchronization summary
     */
    @Transactional
    public MachineSyncResponse syncPorts(
            String machineId,
            String apiKey) {

        log.info(
                "Starting port synchronization for machine: {}",
                machineId
        );

        // Step 1: Fetch remote ports from Instabox.
        var response =
                instaboxPortsApiClient.getSandboxPorts(
                        machineId,
                        apiKey
                );

        if (response == null || response.ports() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    INVALID_PORT_LIST
            );
        }

        // Step 2: Validate remote port identities.
        Set<String> remoteIds = new HashSet<>();

        for (var port : response.ports()) {

            if (port == null
                    || port.portId() == null
                    || port.portId().isBlank()
                    || !remoteIds.add(port.portId())
                    || (port.machineId() != null
                        && !machineId.equals(port.machineId()))) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        INVALID_PORT_IDENTITY
                );
            }
        }

        // Step 3: Retrieve existing local ports.
        List<InstaboxPortsEntity> localPorts =
                instaboxPortsRepository.findAllByMachineId(
                        machineId
                );

        // Convert existing ports into a lookup map.
        Map<String, InstaboxPortsEntity> existingPorts =
                localPorts.stream()
                        .collect(Collectors.toMap(
                                InstaboxPortsEntity::getPortId,
                                Function.identity()
                        ));

        int inserted = 0;
        int updated = 0;

        // Step 4: Insert or update remote ports.
        for (var port : response.ports()) {

            InstaboxPortsEntity entity =
                    existingPorts.get(port.portId());

            if (entity == null) {

                entity = new InstaboxPortsEntity();
                inserted++;

            } else {

                updated++;
            }

            entity.setMachineId(machineId);
            entity.setPortId(port.portId());
            entity.setPortNumber(port.portNumber());
            entity.setPortName(port.portName());
            entity.setProtocol(port.protocol());
            entity.setUrl(port.url());
            entity.setCreatedAt(port.createdAt());
            entity.setExpiresAt(port.expiresAt());
            entity.setAccess(port.access());

            instaboxPortsRepository.save(entity);
        }

        // Step 5: Identify stale local ports.
        List<InstaboxPortsEntity> stalePorts =
                localPorts.stream()
                        .filter(port ->
                                !remoteIds.contains(port.getPortId())
                        )
                        .toList();

        // Step 6: Delete stale local ports.
        if (!stalePorts.isEmpty()) {

            instaboxPortsRepository.deleteAll(stalePorts);
        }

        int deleted = stalePorts.size();

        log.info(
                "Port synchronization completed. "
                        + "Machine: {}, inserted: {}, updated: {}, "
                        + "deleted: {}, total: {}",
                machineId,
                inserted,
                updated,
                deleted,
                remoteIds.size()
        );

        // Step 7: Return internal synchronization summary.
        return new MachineSyncResponse(
                machineId,
                inserted,
                updated,
                deleted,
                remoteIds.size()
        );
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    /**
     * Converts the remote JSON port response into an entity
     * and updates the existing local port record.
     *
     * @param port remote JSON port response
     * @return mapped port entity
     */
    private InstaboxPortsEntity updatePortDetails(JsonNode port) {

        InstaboxPortsEntity portEntity =
                objectMapper.treeToValue(
                        port,
                        InstaboxPortsEntity.class
                );

        portEntity.setPortId(
                port.path("id").asString()
        );

        int updatedRows =
                instaboxPortsRepository.updatePort(portEntity);

        log.info(
                "Updated {} port records for machineId: {}, portId: {}",
                updatedRows,
                portEntity.getMachineId(),
                portEntity.getPortId()
        );

        return portEntity;
    }
}