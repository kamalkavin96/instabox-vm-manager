package com.kamalkavin96.backend.instabox.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;
import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;
import com.kamalkavin96.backend.instabox.dto.response.port.InstaboxPortsResponseDto;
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

@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxPortService {

    private final InstaboxPortsRepository instaboxPortsRepository;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaboxPortsApiClient instaboxPortsApiClient;
    private final ObjectMapper objectMapper;

    public List<InstaboxPortsResponseDto> getAllmachinePorts() {
        return instaboxPortsRepository.findAllMachinesPorts();
    }

    @Transactional
    public void syncMachinePorts(String machineId, String apiKey) {
        InstaboxPortListResponseDto ports = instaboxPortsApiClient.getSandboxPorts(machineId, apiKey);
        List<Port> portsList = ports.ports();
        portsList.forEach(port -> {

            InstaboxPortsEntity instaboxPortsEntity = new InstaboxPortsEntity();
            instaboxPortsEntity.setPortId(port.portId());
            instaboxPortsEntity.setPortName(port.portName());
            instaboxPortsEntity.setPortNumber(port.portNumber());
            instaboxPortsEntity.setUrl(port.url());
            instaboxPortsEntity.setMachineId(machineId);
            instaboxPortsEntity.setProtocol(port.protocol());
            instaboxPortsEntity.setCreatedAt(port.createdAt());
            instaboxPortsEntity.setExpiresAt(port.expiresAt());
            instaboxPortsEntity.setAccess(port.access());

            InstaboxPortsEntity savedPort = upSertPort(instaboxPortsEntity);

        });

    }

    @Transactional
    public InstaboxPortsEntity upSertPort(
            InstaboxPortsEntity port) {

        if (port == null) {

            throw new IllegalArgumentException(
                    "Port entity is required");
        }

        if (port.getMachineId() == null
                || port.getMachineId().isBlank()) {

            throw new IllegalArgumentException(
                    "Machine ID is required");
        }

        if (port.getPortId() == null
                || port.getPortId().isBlank()) {

            throw new IllegalArgumentException(
                    "Port ID is required");
        }

        instaboxPortsRepository

                .findByMachineIdAndPortId(

                        port.getMachineId(),

                        port.getPortId())

                .ifPresent(existing -> port.setId(existing.getId()));

        return instaboxPortsRepository.save(port);
    }

    public InstaboxPortsEntity renameMachinePort(String machineId, AddMachinePortRequest addMachinePortRequest) {

        InstaboxMachineEntity instaboxMachine = instaboxMachineRepository
                .findByMachineId(machineId)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found: " + machineId));

        InstaboxOrganizationEntity instaboxOrganization = instaboxOrganizationRepository
                .findByOrganizationId(instaboxMachine.getOrganizationId())
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                                "Organization not found: " + machineId));

        String apiKey = instaboxOrganization.getApiKey();
        JsonNode data = instaboxPortsApiClient.addMachinePort(machineId, apiKey, addMachinePortRequest);
        return updatePortDetails(data);
    }

    @Transactional
    public Long deleteByMachineId(String machineId) {
        return instaboxPortsRepository.deleteByMachineId(machineId);
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    private InstaboxPortsEntity updatePortDetails(JsonNode port) {

        InstaboxPortsEntity portEntity = objectMapper.treeToValue(port, InstaboxPortsEntity.class);
        portEntity.setPortId(port.path("id").asString());
        int updatedRows = instaboxPortsRepository.updatePort(portEntity);

        log.info("Updated {} port records for machineId: {}, portId: {}",
                updatedRows,
                portEntity.getMachineId(),
                portEntity.getPortId());
        log.info(portEntity.toString());
        return portEntity;
    }

}
