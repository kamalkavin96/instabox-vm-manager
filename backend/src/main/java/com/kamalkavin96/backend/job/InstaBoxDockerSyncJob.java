package com.kamalkavin96.backend.job;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSshCollectorService;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSyncService.DockerMachinePayloads;
import com.kamalkavin96.backend.service.instabox.InstaboxMachineService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

// @Component
@Slf4j
@RequiredArgsConstructor
public class InstaBoxDockerSyncJob {

    @Value("${instabox.docker.sync.enabled:true}")
    private boolean syncEnabled;

    private final InstaboxMachineService instaboxMachineService;
    private final InstaBoxDockerSshCollectorService dockerSshCollectorService;

    @Scheduled(fixedDelayString = "${instabox.docker.sync.fixed-delay-ms:1000}")
    public void syncMachineDocker() {
        if (!syncEnabled) {
            return;
        }

        List<InstaboxMachine> machineList = instaboxMachineService.getAll();

        machineList.forEach(machine -> {
            String machineId = machine.getMachineId();
            if (machineId == null || machineId.isBlank()) {
                return;
            }

            try {
                DockerMachinePayloads payloads = dockerSshCollectorService.collectAndSync(machine);
                log.info(
                        "Machine ID: {}, Docker Sync Completed (containersPayload={}, imagesPayload={}, networksPayload={}, volumesPayload={})",
                        machineId,
                        payloads.containersJson() != null,
                        payloads.imagesJson() != null,
                        payloads.networksJson() != null,
                        payloads.volumesJson() != null);
            } catch (Exception ex) {
                log.warn("Machine ID: {}, Docker Sync Failed: {}", machineId, ex.getMessage());
            }
        });
    }
}