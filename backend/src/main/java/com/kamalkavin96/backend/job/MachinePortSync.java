package com.kamalkavin96.backend.job;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.entity.instabox.MachinePorts;
import com.kamalkavin96.backend.repository.instabox.MachinePortsRepository;
import com.kamalkavin96.backend.service.InstaboxService;
import com.kamalkavin96.backend.service.instabox.InstaboxMachineService;
import com.kamalkavin96.backend.service.instabox.MachinePortService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

// @Component
@Slf4j
@RequiredArgsConstructor
public class MachinePortSync {

    @Value("${instabox.ports.sync.enabled:true}")
    private boolean syncEnabled;

    private final InstaboxMachineService instaboxMachineService;
    private final MachinePortsRepository machinePortsRepository;
    private final InstaboxService instaboxService;
    private final ObjectMapper objectMapper;

    

    @Scheduled(cron = "${instabox.port.sync.cron:0 */2 * * * *}", zone = "${instabox.port.sync.zone:UTC}")
    public void syncMachinePorts() {

        if (syncEnabled) {
            List<InstaboxMachine> machineList = instaboxMachineService.getAll();

            machineList.forEach(machine -> {

                String machineId = machine.getMachineId();
                JsonNode portList = instaboxService.getMachinePorts(machineId);
                List<MachinePorts> machinePorts = objectMapper.convertValue(
                        portList,new TypeReference<List<MachinePorts>>() {});

                List<MachinePorts> newPorts = machinePorts.stream()
                        .filter(port -> !machinePortsRepository.existsByMachineIdAndPortId(
                                machineId, port.getPortId()))
                        .toList();

                if (!newPorts.isEmpty()) {
                    machinePortsRepository.saveAll(newPorts);
                }

                log.info("Machine ID: {}, Total Ports: {}, New Ports Saved: {}",
                        machineId, machinePorts.size(), newPorts.size());
            });

        }
    }

}
