package com.kamalkavin96.backend.controller.docker;

import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerQueryService;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerQueryService.FleetDockerSnapshotDto;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSshCollectorService;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSyncService.DockerMachinePayloads;
import com.kamalkavin96.backend.service.instabox.InstaboxMachineService;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/instabox/docker")
@RequiredArgsConstructor
public class InstaBoxDockerController {

    private final InstaBoxDockerQueryService dockerQueryService;
    private final InstaBoxDockerSshCollectorService dockerSshCollectorService;
    private final InstaboxMachineService instaboxMachineService;

    @GetMapping("/fleet")
    public ResponseEntity<FleetDockerSnapshotDto> getFleet(
            @RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getFleetSnapshot(machineId));
    }

    @GetMapping("/containers")
    public ResponseEntity<List<InstaBoxDockerQueryService.ContainerDetailDto>> getContainers(
            @RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getContainers(machineId));
    }

    @GetMapping("/images")
    public ResponseEntity<?> getImages(@RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getImages(machineId));
    }

    @GetMapping("/volumes")
    public ResponseEntity<?> getVolumes(@RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getVolumes(machineId));
    }

    @GetMapping("/networks")
    public ResponseEntity<?> getNetworks(@RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getNetworks(machineId));
    }

    @GetMapping("/ports")
    public ResponseEntity<?> getPorts(@RequestParam(required = false) String machineId) {
        return ResponseEntity.ok(dockerQueryService.getPorts(machineId));
    }

    @PostMapping("/sync/{machineId}")
    public ResponseEntity<Map<String,Object>> syncMachine(@PathVariable String machineId) {
        InstaboxMachine machine = resolveMachine(machineId);
        DockerMachinePayloads payloads = dockerSshCollectorService.collectAndSync(machine);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("machineId", machine.getMachineId());
        response.put("status", "SYNCED");
        response.put("containersCollected", payloads.containersJson() != null);
        response.put("imagesCollected", payloads.imagesJson() != null);
        response.put("networksCollected", payloads.networksJson() != null);
        response.put("volumesCollected", payloads.volumesJson() != null);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/sync")
    public ResponseEntity<Map<String,Object>> syncAllMachines() {
        List<InstaboxMachine> machines = instaboxMachineService.getAll();
        Map<String, String> results = new LinkedHashMap<>();
        for (InstaboxMachine machine : machines) {
            String mId = machine.getMachineId();
            if (mId == null || mId.isBlank()) {
                continue;
            }
            try {
                dockerSshCollectorService.collectAndSync(machine);
                results.put(mId.trim(), "SYNCED");
            } catch (Exception ex) {
                results.put(mId.trim(), "FAILED: " + ex.getMessage());
            }
        }
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("totalMachines", results.size());
        response.put("results", results);
        return ResponseEntity.ok(response);
    }

    private InstaboxMachine resolveMachine(String machineId) {
        if (machineId == null || machineId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "machineId is required");
        }
        String trimmedId = machineId.trim();
        return instaboxMachineService.getAll().stream()
                .filter(m -> trimmedId.equals(m.getMachineId()))
                .findFirst()
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "InstaboxMachine not found for machineId: " + trimmedId));
    }
}