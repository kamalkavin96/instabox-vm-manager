package com.kamalkavin96.backend.service.instabox;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.client.instabox.InstaboxPortsApiClient;
import com.kamalkavin96.backend.dto.instabox.MachinesPortsDto;
import com.kamalkavin96.backend.dto.instabox.client.AddMachinePortRequest;
import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.entity.instabox.InstaboxOrganization;
import com.kamalkavin96.backend.entity.instabox.MachinePorts;
import com.kamalkavin96.backend.repository.instabox.InstaboxMachineRepository;
import com.kamalkavin96.backend.repository.instabox.InstaboxOrganizationRepository;
import com.kamalkavin96.backend.repository.instabox.MachinePortsRepository;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Service 
@RequiredArgsConstructor 
public class MachinePortService {

    private final InstaboxPortsApiClient instaboxPortsApiClient;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final MachinePortsRepository machinePortsRepository;

    public JsonNode addMachinePorts(String machineId, AddMachinePortRequest addMachinePortRequest){

        InstaboxMachine instaboxMachine = instaboxMachineRepository.findByMachineId(machineId).orElseThrow(null);
        InstaboxOrganization instaboxOrganization = instaboxOrganizationRepository.findByOrganizationId(instaboxMachine.getOrganizationId()).orElseThrow(null);
        String apiKey = instaboxOrganization.getApiKey();

        return instaboxPortsApiClient.addMachinePort(machineId, apiKey, addMachinePortRequest);
    }

    public JsonNode removeMachinePorts(String machineId, Long port){

        InstaboxMachine instaboxMachine = instaboxMachineRepository.findByMachineId(machineId).orElseThrow(null);
        InstaboxOrganization instaboxOrganization = instaboxOrganizationRepository.findByOrganizationId(instaboxMachine.getOrganizationId()).orElseThrow(null);
        String apiKey = instaboxOrganization.getApiKey();
        return instaboxPortsApiClient.removeMachinePort(machineId, port, apiKey);
    }

    public List<MachinesPortsDto> getAllmachinePorts(){
        return machinePortsRepository.findAllMachinesPorts();
    }
}
